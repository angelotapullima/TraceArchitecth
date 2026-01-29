<script setup lang="ts">
import { ref, watchEffect, computed } from "vue";
import SequenceDiagram from "../components/SequenceDiagram.vue";
import HealthBar from "../components/HealthBar.vue";
import emitter from "../eventBus";

// Use defineProps to get the route param
const props = defineProps<{
  id?: string;
}>();

// --- Interfaces ---
export interface Lifeline {
  id: string;
  name: string;
}
export interface Step {
  from: string;
  to: string;
  action: string;
  duration: number;
  status: "success" | "error" | "blocked";
  startTime: string;
  errorDetails?: string;
}
export interface SequenceDiagramData {
  traceId: string;
  operationName: string;
  startTime: string;
  lifelines: Lifeline[];
  steps: Step[];
}

// --- Data Fetching ---
const diagramData = ref<SequenceDiagramData | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

const fetchTraceData = async (traceId: string) => {
  loading.value = true;
  error.value = null;
  diagramData.value = null;
  try {
    const response = await fetch(`/${traceId}?t=${new Date().getTime()}`);
    if (!response.ok) {
      throw new Error(
        `Trace file not found or HTTP error! status: ${response.status}`,
      );
    }
    const data: SequenceDiagramData = await response.json();
    diagramData.value = data;
  } catch (e: any) {
    error.value = e.message;
    console.error(`Failed to fetch diagram data for ${traceId}:`, e);
  } finally {
    loading.value = false;
  }
};

// --- Analysis ---
const traceAnalysis = computed(() => {
  if (!diagramData.value) {
    return null;
  }
  const steps = diagramData.value.steps;
  if (steps.length === 0) {
    return {
      slowestStep: null,
      errorCount: 0,
      totalSteps: 0,
      totalDuration: 0,
    };
  }
  const slowestStep = [...steps].sort((a, b) => b.duration - a.duration)[0];
  const errorCount = steps.filter((s) => s.status !== "success").length;
  const totalDuration =
    new Date(steps[steps.length - 1].startTime).getTime() +
    steps[steps.length - 1].duration -
    new Date(diagramData.value.startTime).getTime();

  return {
    slowestStep: { action: slowestStep.action, duration: slowestStep.duration },
    errorCount,
    totalSteps: steps.length,
    totalDuration,
  };
});

// Watch for changes in the 'id' prop from the router
watchEffect(() => {
  if (props.id) {
    fetchTraceData(props.id);
  } else {
    loading.value = false;
    error.value = null;
    diagramData.value = null;
    emitter.emit("analysis-updated", null); // Clear analysis when no trace is selected
  }
});

// Emit analysis data whenever it changes
watchEffect(() => {
  emitter.emit("analysis-updated", traceAnalysis.value);
});
</script>

<template>
  <div class="trace-detail-container">
    <div v-if="loading" class="detail-message">Loading diagram...</div>
    <div v-else-if="error" class="detail-message error">
      Error loading diagram: {{ error }}
    </div>
    <div v-else-if="diagramData">
              <div class="info-panel">
                <div class="info-item">
                  <span>Operation:</span>
                  <strong>{{ diagramData.operationName }}</strong>
                </div>
                <div class="info-item">
                  <span>Start Time:</span>
                  <strong>{{ new Date(diagramData.startTime).toLocaleString() }}</strong>
                </div>
              </div>
              <SequenceDiagram :diagram="diagramData" :key="diagramData.traceId" />
          </div>
    <div v-else class="detail-message">
      <h2>Welcome to Trace-Architect</h2>
      <p>Select a trace from the list on the left to begin analysis.</p>
    </div>
  </div>
</template>

<style scoped>
/* Styles remain largely the same, but remove grid-container if it exists */
.trace-detail-container {
  padding: 24px;
  height: 100%;
  box-sizing: border-box;
}
.detail-message {
  padding: 2rem;
  margin-top: 2rem;
  color: var(--text-secondary);
  background-color: var(--bg-color-lighter);
  border-radius: 8px;
  text-align: center;
  border: 1px dashed var(--border-color);
}
.detail-message.error {
  color: var(--accent-red);
  border-color: var(--accent-red);
}
h2 {
  color: var(--text-primary);
}

.info-panel {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
}
.info-item {
  display: flex;
  flex-direction: column;
}
.info-item span {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 4px;
}
.info-item strong {
  font-family: "SF Mono", "Fira Code", "Fira Mono", "Roboto Mono", monospace;
  font-size: 0.95rem;
  word-break: break-all;
}
.canvas-instructions {
  padding: 12px 16px;
  background-color: var(--accent-blue);
  color: #fff;
  border-radius: 8px;
  margin-bottom: 16px;
  text-align: center;
  font-size: 0.9rem;
}
</style>
