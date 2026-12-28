import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/formal-languages/',
  build: { manifest: true },
  plugins: [
    react(),
    {
      // GitHub Pages needs a physical entry point for direct visits to /lab.
      name: 'lab-entry',
      enforce: 'post',
      generateBundle(_, bundle) {
        const index = bundle['index.html'];
        if (index?.type === 'asset') {
          this.emitFile({ type: 'asset', fileName: 'lab/index.html', source: index.source });
        }
      },
    },
  ],
});
