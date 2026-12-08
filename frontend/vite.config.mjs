import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  root: './frontend',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../src/views',
    emptyOutDir: true,
    chunkSizeWarningLimit: 600
  },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' }
  }
});
