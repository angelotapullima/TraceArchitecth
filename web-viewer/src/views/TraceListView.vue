<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';

const traceList = ref<string[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);

onMounted(async () => {
  try {
    const response = await fetch(`/index.json?t=${new Date().getTime()}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data: string[] = await response.json();
    traceList.value = data.sort().reverse(); // Show newest first assuming filenames are sortable
  } catch (e: any) {
    error.value = e.message;
    console.error('Failed to fetch trace index:', e);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="trace-list-container">
    <div v-if="loading" class="list-message">Loading trace list...</div>
    <div v-else-if="error" class="list-message error">Error: {{ error }}</div>
    <div v-else-if="traceList.length > 0">
      <h3 class="recent-logs-title">Available Traces</h3>
      <ul class="trace-list">
        <li v-for="traceFile in traceList" :key="traceFile">
          <RouterLink :to="{ name: 'TraceDetail', params: { id: traceFile } }" class="trace-item">
            <span class="icon">📄</span> 
            <div class="trace-info">
                <span class="trace-name">{{ traceFile }}</span>
            </div>
            <span class="status-dot"></span>
          </RouterLink>
        </li>
      </ul>
    </div>
    <div v-else class="list-message">No traces found.</div>
  </div>
</template>

<style scoped>
.trace-list-container {
  padding: 1rem 0;
}
.recent-logs-title {
    font-size: 0.8rem;
    color: var(--text-secondary);
    margin-bottom: 1rem;
    text-transform: uppercase;
    font-weight: bold;
    letter-spacing: 0.5px;
}
.trace-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.trace-list li {
  margin-bottom: 0.5rem;
}
.trace-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background-color: var(--bg-color-light);
  border-radius: 6px;
  text-decoration: none;
  color: var(--text-primary);
  transition: background-color 0.2s ease-in-out;
  border: 1px solid var(--border-color);
}
.trace-item:hover, .trace-item.router-link-active {
  background-color: var(--bg-color-lighter);
  border-color: var(--accent-green);
}
.trace-item .icon {
  font-size: 1.2rem;
  color: var(--text-secondary);
}
.trace-info {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
}
.trace-name {
    font-weight: bold;
    font-size: 0.9rem;
    word-break: break-all;
}
.status-dot {
    width: 8px;
    height: 8px;
    background-color: var(--accent-green);
    border-radius: 50%;
}
.list-message {
  padding: 1rem;
  color: var(--text-secondary);
  background-color: var(--bg-color-lighter);
  border-radius: 6px;
  text-align: center;
}
.list-message.error {
  color: var(--accent-red);
  border: 1px solid var(--accent-red);
}
</style>
