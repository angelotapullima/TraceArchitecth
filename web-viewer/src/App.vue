<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import emitter from './eventBus';
import InspectorPanel from './components/InspectorPanel.vue';

const currentAnalysis = ref(null);
const selectedStep = ref(null);

const handleAnalysisUpdate = (analysis: any) => {
  currentAnalysis.value = analysis;
  selectedStep.value = null; 
};

const handleStepSelected = (step: any) => {
    selectedStep.value = step;
};

onMounted(() => {
  emitter.on('analysis-updated', handleAnalysisUpdate);
  emitter.on('step-selected', handleStepSelected);
});

onUnmounted(() => {
  emitter.off('analysis-updated', handleAnalysisUpdate);
  emitter.off('step-selected', handleStepSelected);
});
</script>

<template>
  <div id="app-layout">
    <aside class="sidebar-left">
      <header class="app-header">
        <h2>Trace-Architect</h2>
        <span>BETA V2.1</span>
      </header>
      <nav>
        <button class="upload-btn">Upload Trace Log</button>
        <div class="tabs">
          <a href="#" class="tab active">Session</a>
          <a href="#" class="tab">History</a>
        </div>
        <router-view name="sidebar"></router-view>
      </nav>
    </aside>

    <main class="main-content">
      <router-view />
    </main>
    
    <aside class="sidebar-right">
      <header class="right-header">
         <span>INSPECTOR</span>
      </header>
      <div v-if="currentAnalysis">
        <InspectorPanel :analysis="currentAnalysis" :selected-step="selectedStep" />
      </div>
      <div v-else class="inspector-placeholder">
        <p>Select a trace to see its analysis.</p>
      </div>
    </aside>
  </div>
</template>

<style>
:root {
  --bg-color: #1a1a1a;
  --bg-color-light: #2a2a2e;
  --bg-color-lighter: #3c3c41;
  --border-color: #444;
  --text-primary: #f0f0f0;
  --text-secondary: #a0a0a0;
  --accent-green: #00e676;
  --accent-blue: #2979ff;
  --accent-red: #ff5252;
}

body, html {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  background-color: var(--bg-color);
  color: var(--text-primary);
  font-size: 14px;
  overflow: hidden;
}

#app-layout {
  display: grid;
  grid-template-columns: 280px 1fr 320px;
  height: 100vh;
}

.sidebar-left, .sidebar-right, .main-content {
  background-color: var(--bg-color-light);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  height: 100vh;
  box-sizing: border-box;
}

.sidebar-left {
  border-right: 1px solid var(--border-color);
}

.main-content {
  padding: 0;
  background-color: var(--bg-color);
  overflow: hidden;
}

.sidebar-right {
  border-left: 1px solid var(--border-color);
}
.right-header {
  color: var(--text-secondary);
  text-transform: uppercase;
  font-size: 0.8rem;
  letter-spacing: 0.5px;
  font-weight: bold;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--border-color);
}
.inspector-placeholder {
    text-align: center;
    color: var(--text-secondary);
    margin-top: 2rem;
}

.app-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 2rem;
  flex-shrink: 0;
}

.app-header h2 {
  margin: 0;
  font-size: 1.25rem;
}

.app-header span {
  font-size: 0.75rem;
  padding: 0.2rem 0.4rem;
  background-color: var(--bg-color-lighter);
  border-radius: 4px;
  font-weight: bold;
}
nav {
    overflow-y: auto;
}

.upload-btn {
  width: 100%;
  padding: 0.8rem;
  background-color: var(--accent-green);
  color: #1a1a1a;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  margin-bottom: 1.5rem;
}

.tabs {
  display: flex;
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 1rem;
}
.tab {
  flex: 1;
  text-align: center;
  padding: 0.8rem;
  text-decoration: none;
  color: var(--text-secondary);
  border-bottom: 2px solid transparent;
}
.tab.active {
  color: var(--text-primary);
  border-bottom-color: var(--accent-green);
}
</style>