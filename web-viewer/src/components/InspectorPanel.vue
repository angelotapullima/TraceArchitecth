<script setup lang="ts">
import { defineProps } from 'vue';
import type { Step } from './TraceDetailView.vue';

const props = defineProps<{
  analysis: {
    slowestStep: { action: string; duration: number } | null;
    errorCount: number;
    totalSteps: number;
    totalDuration: number;
  } | null,
  selectedStep: Step | null
}>();

const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
}

</script>

<template>
  <div class="inspector-panel">
    <!-- Selected Step Details -->
    <div v-if="selectedStep" class="details-section">
        <h4>Step Details</h4>
        <div class="step-title" :class="selectedStep.status">
            <span class="status-icon">{{ selectedStep.status === 'success' ? '✓' : '✗' }}</span>
            <span class="action">{{ selectedStep.action }}</span>
        </div>
        <div class="detail-grid">
            <div class="detail-item">
                <span class="label">Status</span>
                <span class="value" :class="selectedStep.status">{{ selectedStep.status.toUpperCase() }}</span>
            </div>
            <div class="detail-item">
                <span class="label">Duration</span>
                <span class="value">{{ formatDuration(selectedStep.duration) }}</span>
            </div>
        </div>
        <div v-if="selectedStep.errorDetails" class="error-details">
            <span class="label">Error Details</span>
            <p>{{ selectedStep.errorDetails }}</p>
        </div>
    </div>

    <!-- Overall Trace Analysis (fallback) -->
    <div v-if="!selectedStep && analysis">
        <h4>Trace Analysis</h4>
        <div class="stats">
            <div class="stat-item">
                <span class="label">Total Duration</span>
                <span class="value">{{ formatDuration(analysis.totalDuration) }}</span>
            </div>
            <div class="stat-item">
                <span class="label">Total Steps</span>
                <span class="value">{{ analysis.totalSteps }}</span>
            </div>
            <div class="stat-item error">
                <span class="label">Errors / Blocks</span>
                <span class="value">{{ analysis.errorCount }}</span>
            </div>
        </div>

        <div v-if="analysis.slowestStep" class="slowest-step">
            <span class="label">Bottleneck</span>
            <div class="slowest-step-details">
                <span class="action">{{ analysis.slowestStep.action }}</span>
                <span class="duration">{{ formatDuration(analysis.slowestStep.duration) }}</span>
            </div>
        </div>
    </div>
  </div>
</template>

<style scoped>
.inspector-panel {
    background-color: var(--bg-color);
    padding: 1rem;
    border-radius: 8px;
}
h4 {
    margin: 0 0 1rem 0;
    color: var(--text-secondary);
    text-transform: uppercase;
    font-size: 0.8rem;
    letter-spacing: 0.5px;
}
.stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
}
.stat-item, .detail-item {
    display: flex;
    flex-direction: column;
    padding: 0.75rem;
    background-color: var(--bg-color-lighter);
    border-radius: 6px;
}
.label {
    font-size: 0.8rem;
    color: var(--text-secondary);
    margin-bottom: 0.25rem;
}
.value {
    font-size: 1.1rem;
    font-weight: bold;
    color: var(--text-primary);
}
.stat-item.error .value { color: var(--accent-red); }

.slowest-step .label {
    font-size: 0.8rem;
    color: var(--text-secondary);
    text-transform: uppercase;
    font-weight: bold;
}
.slowest-step-details {
    margin-top: 0.5rem;
    padding: 1rem;
    background-color: var(--bg-color-lighter);
    border-radius: 6px;
    border-left: 3px solid var(--accent-blue);
}
.action {
    display: block;
    font-weight: bold;
    word-break: break-all;
    font-size: 1rem;
}
.duration {
    display: block;
    margin-top: 0.25rem;
    font-size: 0.9rem;
    color: var(--accent-blue);
}

/* Selected Step Styles */
.details-section {
    animation: fadeIn 0.3s ease-in-out;
}
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
}
.step-title {
    font-size: 1.1rem;
    font-weight: bold;
    margin-bottom: 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}
.step-title .status-icon {
    font-size: 1.2rem;
}
.step-title.success { color: var(--accent-green); }
.step-title.error, .step-title.blocked { color: var(--accent-red); }

.detail-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    margin-bottom: 1rem;
}
.detail-item .value.success { color: var(--accent-green); }
.detail-item .value.error, .detail-item .value.blocked { color: var(--accent-red); }
.error-details {
    margin-top: 1rem;
    padding: 1rem;
    background-color: rgba(255, 82, 82, 0.1);
    border-radius: 6px;
    border: 1px solid var(--accent-red);
}
.error-details p {
    margin: 0;
    font-family: "SF Mono", "Fira Code", monospace;
    color: var(--text-primary);
}
</style>