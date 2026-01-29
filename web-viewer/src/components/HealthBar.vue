<script setup lang="ts">
import { defineProps, computed } from 'vue';
import type { Step } from '../App.vue';

const props = defineProps<{
  steps: Step[];
}>();

const healthStats = computed(() => {
  const totalSteps = props.steps.length;
  if (totalSteps === 0) {
    return {
      percentage: 100,
      errors: 0,
      total: 0,
    };
  }

  const errorSteps = props.steps.filter(step => step.status === 'error' || step.status === 'blocked').length;
  const successSteps = totalSteps - errorSteps;
  const percentage = Math.max(0, (successSteps / totalSteps) * 100);

  return {
    percentage,
    errors: errorSteps,
    total: totalSteps,
  };
});

const healthBarColor = computed(() => {
  const perc = healthStats.value.percentage;
  if (perc > 60) return '#4CAF50'; // Green
  if (perc > 30) return '#FFC107'; // Amber
  return '#F44336'; // Red
});

</script>

<template>
  <div class="health-bar-container">
    <h3>System Health</h3>
    <div class="bar-wrapper">
      <div class="bar-background">
        <div 
          class="bar-foreground" 
          :style="{ width: healthStats.percentage + '%', backgroundColor: healthBarColor }"
        ></div>
      </div>
      <span class="bar-label">
        {{ healthStats.percentage.toFixed(0) }}% Success ({{ healthStats.total - healthStats.errors }} / {{ healthStats.total }})
      </span>
    </div>
  </div>
</template>

<style scoped>
.health-bar-container {
  margin-bottom: 20px;
  padding: 15px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background-color: #f9f9f9;
}
h3 {
  margin: 0 0 10px 0;
  font-size: 16px;
  color: #333;
}
.bar-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
}
.bar-background {
  flex-grow: 1;
  height: 20px;
  background-color: #e0e0e0;
  border-radius: 10px;
  overflow: hidden;
}
.bar-foreground {
  height: 100%;
  border-radius: 10px;
  transition: width 0.5s ease-in-out, background-color 0.5s ease-in-out;
}
.bar-label {
  font-weight: bold;
  font-size: 14px;
  min-width: 150px;
  text-align: right;
}
</style>
