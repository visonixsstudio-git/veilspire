import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    // Do not publish source maps by default.
    sourcemap: false,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
});
