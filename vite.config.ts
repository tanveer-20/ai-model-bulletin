import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    strictPort: true
  },
  build: {
    // The manifest names every chunk and what pulls it in, which is what the
    // bundle budget is measured against: the entry chunk and everything it
    // pulls in statically is what a reader waits for.
    manifest: true,
    // A chunk above this size is worth splitting by hand.
    chunkSizeWarningLimit: 300
  }
});
