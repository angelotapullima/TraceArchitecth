import * as fs from 'fs';
import * as path from 'path';
import csv from 'csv-parser';
import { Command } from 'commander';

export interface AppInsightsRow {
    "timestamp [UTC]": string;
    message: string;
    severityLevel: string;
    itemType: string;
    customDimensions: string;
    customMeasurements: string;
    operation_Name: string;
    operation_Id: string;
    operation_ParentId: string;
    id: string;
    name: string;
    url: string;
    success: string;
    resultCode: string;
    duration: string;
    target: string;
    type: string;
    cloud_RoleName: string;
    [key: string]: any;
}

export interface Lifeline {
    id: string;
    name: string;
}

export interface Step {
    from: string;
    to: string;
    action: string;
    duration: number;
    status: 'success' | 'error' | 'blocked';
    startTime: string;
    errorDetails?: string;
}

export interface SequenceDiagram {
    traceId: string;
    operationName: string;
    startTime: string;
    lifelines: Lifeline[];
    steps: Step[];
}

interface TraceNode {
    row: AppInsightsRow;
    children: TraceNode[];
    parent?: TraceNode;
}

function getLifelineName(row: AppInsightsRow, isTarget: boolean = false): string {
    if (isTarget && row.target) {
      if (row.target.includes('stacdsadsss001.blob.core.windows.net')) return 'Azure Blob Storage';
      if (row.target.includes('salesforce.com') || row.target.includes('credicorpcapitalcol--devact')) return 'Salesforce-API';
      if (row.target.includes('apim-shared-dev-006-eu2-arqsop.azure-api.net')) return 'APIM Shared';
      if (row.target.includes('azure-api.net') && row.target.includes('apim-shared-dev')) return 'APIM Shared';
    }
    if (row.cloud_RoleName) {
      switch (row.cloud_RoleName) {
        case 'apim-shared-dev-006-eu2-arqsop East US 2':
        case 'apim-shared-dev-006':
        case 'apim-shared-dev-009-eu2-arqsop East US 2':
          return 'APIM Shared';
        case 'APSV-DS-AD-SSS-010':
          return 'Experience API';
        case 'APSV-DS-LAB-SSS-036':
        case 'lab-digitalplatform-seguridad':
          return 'Security API';
        case 'APSV-DS-AD-SSS-013':
          return 'PDF Generator API';
        case 'APSV-DS-AD-SSS-012':
          return 'Campaign Client API';
        case 'APSV-DS-PORTALPVP-SSS-016':
          return 'Portal PVP API';
        default:
          return row.cloud_RoleName;
      }
    }
    if (isTarget && row.target) {
        try {
            const url = new URL(row.target);
            if (url.hostname.includes('azurewebsites.net')) return url.hostname.split('.')[0];
            return url.hostname;
        } catch (e) {}
    } else if (row.url) {
        try {
            const url = new URL(row.url);
            if (url.hostname.includes('azurewebsites.net')) return url.hostname.split('.')[0];
        } catch (e) {}
    }
    return 'Client/User';
}

function normalizeDuration(durationStr: string): number {
    if (!durationStr) return 0;
    const numValue = parseFloat(durationStr);
    if (!isNaN(numValue)) return numValue;
    return 0;
}

function simplifyActionName(row: AppInsightsRow): string {
    let action = row.operation_Name || row.name || 'Unknown Action';
    try {
        const urlPath = row.url ? new URL(row.url).pathname : (row.target ? new URL(row.target).pathname : '');
        if (urlPath) {
            const method = action.split(' ')[0];
            if (['POST', 'GET', 'PUT', 'DELETE', 'HEAD'].includes(method)) {
                action = `${method} ${urlPath}`;
            } else {
                action = urlPath;
            }
        }
    } catch (e) {}
    
    action = action.replace(/api-.*?;rev=\d+ - /, '').trim();
    action = action.split('?')[0].trim();
    return action;
}


function parseCustomDate(dateString: string): Date {
    if (!dateString) return new Date(0);
    try {
        const parts = dateString.match(/(\d+)\/(\d+)\/(\d+), (\d+):(\d+):(\d+)\.(\d+) (AM|PM)/);
        if (!parts) {
            const fallbackParts = dateString.match(/(\d+)\/(\d+)\/(\d+), (\d+):(\d+):(\d+) (AM|PM)/);
            if(!fallbackParts) return new Date(0);

            const [, month, day, year, hours, minutes, seconds, ampm] = fallbackParts;
            let adjustedHours = parseInt(hours, 10);
            if (ampm.toUpperCase() === 'PM' && adjustedHours < 12) adjustedHours += 12;
            if (ampm.toUpperCase() === 'AM' && adjustedHours === 12) adjustedHours = 0;
            return new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day), adjustedHours, parseInt(minutes), parseInt(seconds)));
        }

        const [, month, day, year, hours, minutes, seconds, ms, ampm] = parts;
        let adjustedHours = parseInt(hours, 10);
        if (ampm.toUpperCase() === 'PM' && adjustedHours < 12) adjustedHours += 12;
        if (ampm.toUpperCase() === 'AM' && adjustedHours === 12) adjustedHours = 0;

        return new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day), adjustedHours, parseInt(minutes), parseInt(seconds), parseInt(ms)));
    } catch (e) {
        console.error(`Could not parse date: ${dateString}`);
        return new Date(0);
    }
}

function reconstructTraces(allRows: AppInsightsRow[]): SequenceDiagram[] {
    const traces = new Map<string, AppInsightsRow[]>();
    allRows.forEach(row => {
        if (!traces.has(row.operation_Id)) traces.set(row.operation_Id, []);
        traces.get(row.operation_Id)!.push(row);
    });

    const sequenceDiagrams: SequenceDiagram[] = [];

    for (const [operationId, rows] of traces.entries()) {
        rows.sort((a, b) => parseCustomDate(a["timestamp [UTC]"]).getTime() - parseCustomDate(b["timestamp [UTC]"]).getTime());

        const lifelinesMap = new Map<string, Lifeline>();
        const getOrCreateLifeline = (name: string): Lifeline => {
            if (!lifelinesMap.has(name)) {
                lifelinesMap.set(name, { id: `L${lifelinesMap.size + 1}`, name });
            }
            return lifelinesMap.get(name)!;
        };
        getOrCreateLifeline('Client/User');

        const nodes: { [id: string]: TraceNode } = {};
        let rootNode: TraceNode | undefined;

        rows.forEach(row => {
            nodes[row.id] = { row, children: [] };
        });

        rows.forEach(row => {
            const node = nodes[row.id];
            if (row.operation_ParentId && nodes[row.operation_ParentId]) {
                const parentNode = nodes[row.operation_ParentId];
                parentNode.children.push(node);
                node.parent = parentNode;
            }
        });

        for (const row of rows) {
            const node = nodes[row.id];
            if (!node.parent && row.itemType === 'request') {
                rootNode = node;
                break;
            }
        }
        if (!rootNode) continue;

        const steps: Step[] = [];

        const traverse = (node: TraceNode) => {
            const { row, parent } = node;

            let fromLifeline: Lifeline;
            let toLifeline: Lifeline;
            let action = simplifyActionName(row);
            let status: 'success' | 'error' | 'blocked' = row.success === 'True' ? 'success' : 'error';
            const duration = normalizeDuration(row.duration);
            let errorDetails = status === 'error' ? row.resultCode || row.outerMessage : undefined;

            if (row.itemType === 'request') {
                toLifeline = getOrCreateLifeline(getLifelineName(row));
                fromLifeline = parent ? getOrCreateLifeline(getLifelineName(parent.row, parent.row.itemType === 'dependency')) : getOrCreateLifeline('Client/User');
            } else if (row.itemType === 'dependency') {
                fromLifeline = getOrCreateLifeline(getLifelineName(row));
                toLifeline = getOrCreateLifeline(getLifelineName(row, true));
            } else if (row.itemType === 'exception' && row.outerMessage?.includes('OperationParameterNotDefined')) {
                const parentRequestNode = findParentRequest(node);
                if (parentRequestNode) {
                    const parentAction = simplifyActionName(parentRequestNode.row);
                    const stepToBlock = steps.find(s => s.action === parentAction);
                    if (stepToBlock) {
                        stepToBlock.status = 'blocked';
                        stepToBlock.errorDetails = row.outerMessage;
                        return;
                    }
                }
                fromLifeline = getOrCreateLifeline('Client/User');
                toLifeline = getOrCreateLifeline('APIM Shared');
                status = 'blocked';
                action = 'Blocked Request';
                errorDetails = row.outerMessage;
                steps.push({ from: fromLifeline.id, to: toLifeline.id, action, duration, status, startTime: parseCustomDate(row["timestamp [UTC]"]).toISOString(), errorDetails });
            } else {
                return;
            }
            
            if (fromLifeline.id !== toLifeline.id) {
                 steps.push({ from: fromLifeline.id, to: toLifeline.id, action, duration, status, startTime: parseCustomDate(row["timestamp [UTC]"]).toISOString(), errorDetails });
            }

            node.children.forEach(traverse);
        };

        const findParentRequest = (node: TraceNode): TraceNode | undefined => {
            let current = node.parent;
            while(current) {
                if (current.row.itemType === 'request') {
                    return current;
                }
                current = current.parent;
            }
            return undefined;
        };

        traverse(rootNode);

        sequenceDiagrams.push({
            traceId: operationId,
            operationName: simplifyActionName(rootNode.row),
            startTime: parseCustomDate(rootNode.row["timestamp [UTC]"]).toISOString(),
            lifelines: Array.from(lifelinesMap.values()),
            steps,
        });
    }

    return sequenceDiagrams;
}

async function processLogFile(filePath: string, outputDir: string) {
    console.log(`\nProcessing file: ${filePath}...`);
    const rows: AppInsightsRow[] = [];
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir);
        console.log(`Created output directory: ${outputDir}`);
    }

    return new Promise<void>((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => {
                if (!data.id && data.itemId) {
                  data.id = data.itemId;
                }
                rows.push(data)
            })
            .on('end', () => {
                console.log(`Read ${rows.length} rows. Reconstructing traces...`);
                const diagrams = reconstructTraces(rows);
                console.log(`Found ${diagrams.length} unique traces.`);

                diagrams.forEach(diagram => {
                    const outputFilename = `${diagram.traceId}.json`;
                    const outputPath = path.join(outputDir, outputFilename);
                    fs.writeFileSync(outputPath, JSON.stringify(diagram, null, 2));
                    console.log(`Successfully generated sequence diagram: ${outputPath}`);
                });
                resolve();
            })
            .on('error', (error) => {
                console.error(`Error processing file ${filePath}:`, error);
                reject(error);
            });
    });
}

const program = new Command();

program
    .name('trace-architect-parser')
    .description('Parses Azure Application Insights logs into sequence diagrams.')
    .argument('<file...>', 'Path to one or more CSV log files')
        .action(async (files: string[]) => {
            const outputDir = path.join(process.cwd(), 'output');
            if (!fs.existsSync(outputDir)) {
                fs.mkdirSync(outputDir);
            }
    
            for (const file of files) {
                try {
                    await processLogFile(file, outputDir);
                } catch (e) {
                    console.error(`Failed to process ${file}.`);
                }
            }
    
            try {
                const generatedFiles = fs.readdirSync(outputDir).filter(f => f.endsWith('.json'));
                const webViewerPublicDir = path.join(process.cwd(), '../web-viewer/public');
                if (!fs.existsSync(webViewerPublicDir)) {
                    fs.mkdirSync(webViewerPublicDir, { recursive: true });
                }
                const indexPath = path.join(webViewerPublicDir, 'index.json');
                fs.writeFileSync(indexPath, JSON.stringify(generatedFiles, null, 2));
                console.log(`\nSuccessfully generated index of traces at: ${indexPath}`);
            } catch (e) {
                console.error('Failed to generate trace index:', e);
            }
        });
    
    program.parse(process.argv);