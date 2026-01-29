<script setup lang="ts">
import { defineProps, computed, ref, onMounted, watch } from 'vue';
import Konva from 'konva';
import type { SequenceDiagramData, Step } from './TraceDetailView.vue';
import emitter from '../eventBus'; // <--- FIX: Import the event bus

const props = defineProps<{
  diagram: SequenceDiagramData;
}>();

// --- THEME & STYLING ---
const theme = {
  lifelineHeader: '#2c3e50',
  lifelineHeaderText: '#ecf0f1',
  lifeline: '#34495e',
  text: '#bdc3c7',
  textSecondary: '#7f8c8d',
  success: '#27ae60',
  error: '#c0392b',
  timeAttack: '#f39c12',
  shadow: 'rgba(0,0,0,0.5)',
};

// --- Konva Stage and Layer Setup ---
const stageRef = ref(null);
const layerRef = ref(null); // <--- FIX: Add ref for the layer to animate it

// --- Layout Constants ---
const LIFELINE_SPACING = 220;
const LIFELINE_HEADER_HEIGHT = 40;
const LIFELINE_START_Y = 60;
const PADDING = 60;
const MIN_STEP_HEIGHT = 60;

// --- Computed properties for rendering ---
const timeMetrics = computed(() => {
    if (!props.diagram.startTime || props.diagram.steps.length === 0) {
        return { traceStartTime: Date.now(), totalDuration: 1000, isValid: false };
    }
    const traceStartTime = new Date(props.diagram.startTime).getTime();
    let maxTime = traceStartTime;
    props.diagram.steps.forEach(step => {
        const stepEndTime = new Date(step.startTime).getTime() + step.duration;
        if (stepEndTime > maxTime) {
            maxTime = stepEndTime;
        }
    });
    const totalDuration = maxTime - traceStartTime;
    return { traceStartTime, totalDuration, isValid: true };
});

const stageConfig = computed(() => {
  const width = PADDING * 2 + (props.diagram.lifelines.length - 1) * LIFELINE_SPACING;
  const dynamicHeight = timeMetrics.value.totalDuration > 0 ? timeMetrics.value.totalDuration / 15 : 1000;
  return {
    width: Math.max(1400, width),
    height: Math.max(800, dynamicHeight) + LIFELINE_START_Y + PADDING,
    draggable: true,
  };
});

const pixelsPerMillisecond = computed(() => {
    if (!timeMetrics.value.isValid || timeMetrics.value.totalDuration === 0) return 0;
    const canvasHeight = stageConfig.value.height - LIFELINE_START_Y - PADDING;
    return canvasHeight / timeMetrics.value.totalDuration;
});

const lifelinesWithPositions = computed(() => {
  return props.diagram.lifelines.map((lifeline, index) => ({
    ...lifeline,
    x: PADDING + index * LIFELINE_SPACING,
  }));
});

const lifelineXMap = computed(() => {
  const map = new Map<string, number>();
  lifelinesWithPositions.value.forEach(ll => map.set(ll.id, ll.x));
  return map;
});

const drawableSteps = computed(() => {
    const map = lifelineXMap.value;
    const { traceStartTime, isValid } = timeMetrics.value;
    if (!isValid) return [];
    
    let lastY = 0;

    return props.diagram.steps
        .filter(step => map.has(step.from) && map.has(step.to))
        .map(step => {
            const stepStartTime = new Date(step.startTime).getTime();
            const timeOffset = stepStartTime - traceStartTime;
            let y = LIFELINE_START_Y + (timeOffset * pixelsPerMillisecond.value);

            if (y < lastY + MIN_STEP_HEIGHT) {
                y = lastY + MIN_STEP_HEIGHT;
            }
            lastY = y;

            return { ...step, y };
        });
});

// --- Event Handlers & Animations ---
const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const stage = e.target.getStage();
    if (!stage) return;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    const scaleBy = 1.05;
    const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
    };
    const newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;
    stage.scale({ x: newScale, y: newScale });
    const newPos = {
        x: pointer.x - mousePointTo.x * newScale,
        y: pointer.y - mousePointTo.y * newScale,
    };
    stage.position(newPos);
    stage.batchDraw();
};

const handleStepClick = (step: Step) => {
    emitter.emit('step-selected', step);
};

// Animate layer fade-in
onMounted(() => {
  const layerNode = (layerRef.value as any)?.getNode();
  if (layerNode) {
    layerNode.opacity(0);
    new Konva.Tween({
        node: layerNode,
        opacity: 1,
        duration: 0.5,
        easing: Konva.Easings.EaseIn,
    }).play();
  }
});

watch(() => props.diagram, () => {
    const layerNode = (layerRef.value as any)?.getNode();
    if (layerNode) {
        layerNode.opacity(0);
        new Konva.Tween({
            node: layerNode,
            opacity: 1,
            duration: 0.5,
            easing: Konva.Easings.EaseIn,
        }).play();
    }
}, { deep: true });

</script>

<template>
  <div class="konva-container">
    <v-stage ref="stageRef" :config="stageConfig" @wheel="handleWheel">
      <v-layer ref="layerRef">
        <!-- Background Grid -->
        <v-line v-for="i in 40" :key="`grid-h-${i}`" :config="{ points: [0, i * 100, stageConfig.width, i * 100], stroke: '#333', strokeWidth: 0.5 }" />
        
        <!-- Lifelines -->
        <v-rect
            v-for="lifeline in lifelinesWithPositions"
            :key="`header-box-${lifeline.id}`"
            :config="{ x: lifeline.x - 80, y: 20, width: 160, height: LIFELINE_HEADER_HEIGHT, fill: theme.lifelineHeader, cornerRadius: 8 }"
        />
        <v-text
          v-for="lifeline in lifelinesWithPositions"
          :key="`header-label-${lifeline.id}`"
          :config="{ x: lifeline.x - 80, y: 28, width: 160, height: LIFELINE_HEADER_HEIGHT, text: lifeline.name, fontSize: 16, fontStyle: 'bold', fill: theme.lifelineHeaderText, align: 'center' }"
        />
        <v-line
          v-for="lifeline in lifelinesWithPositions"
          :key="`line-${lifeline.id}`"
          :config="{ points: [lifeline.x, 60, lifeline.x, stageConfig.height], stroke: theme.lifeline, strokeWidth: 1, dash: [10, 5] }"
        />

        <!-- Steps -->
        <v-group
          v-for="step in drawableSteps"
          :key="step.startTime"
          @click="() => handleStepClick(step)"
          @tap="() => handleStepClick(step)"
        >
          <v-arrow
            :config="{
              points: [lifelineXMap.get(step.from), step.y, lifelineXMap.get(step.to), step.y],
              pointerLength: 10, pointerWidth: 8,
              fill: step.status !== 'success' ? theme.error : (step.duration > 2000 ? theme.timeAttack : theme.success),
              stroke: step.status !== 'success' ? theme.error : (step.duration > 2000 ? theme.timeAttack : theme.success),
              strokeWidth: step.duration > 2000 ? 3 : 2,
            }"
          />
          <v-text
            :config="{
              x: (lifelineXMap.get(step.from) + lifelineXMap.get(step.to)) / 2,
              y: step.y - 18,
              text: step.action,
              fontSize: 13, fill: theme.text, align: 'center',
              width: LIFELINE_SPACING, offsetX: LIFELINE_SPACING / 2,
            }"
          />
           <v-text
            :config="{
              x: (lifelineXMap.get(step.from) + lifelineXMap.get(step.to)) / 2,
              y: step.y + 5,
              text: `(${step.duration.toFixed(0)}ms)`,
              fontSize: 11, fill: theme.textSecondary, align: 'center',
              width: LIFELINE_SPACING, offsetX: LIFELINE_SPACING / 2,
            }"
          />
        </v-group>
      </v-layer>
    </v-stage>
  </div>
</template>

<style scoped>
.konva-container {
  border: 1px solid var(--border-color);
  background-color: var(--bg-color);
  cursor: grab;
  border-radius: 8px;
  margin-top: 1rem;
  overflow: hidden; /* Hide scrollbars, as we pan/zoom */
  height: calc(100vh - 150px); /* Give it a viewport-based height */
}
.konva-container:active {
  cursor: grabbing;
}
</style>