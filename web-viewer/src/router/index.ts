import { createRouter, createWebHistory } from 'vue-router';
import TraceListView from '../views/TraceListView.vue';
import TraceDetailView from '../views/TraceDetailView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      components: {
        default: TraceDetailView, // Show a default or empty state
        sidebar: TraceListView
      }
    },
    {
      path: '/trace/:id',
      name: 'TraceDetail',
      components: {
        default: TraceDetailView, // The main canvas view
        sidebar: TraceListView   // The list view, always visible
      },
      props: { default: true, sidebar: false }
    }
  ]
});

export default router;
