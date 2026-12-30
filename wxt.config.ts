import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  manifest: {
    name: 'web2mm - Web to Mind Map',
    description: 'Summarize any webpage into an interactive mind map',
    host_permissions: ['https://ai-saas-gateway.a79350317.workers.dev/*'],
    permissions: ['storage', 'sidePanel', 'activeTab', 'scripting'],
    action: {
      default_title: 'Summarize this page',
    },
  },
});
