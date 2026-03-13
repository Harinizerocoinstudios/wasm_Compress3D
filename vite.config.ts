import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import wasm from "vite-plugin-wasm";
import topLevelAwait from "vite-plugin-top-level-await";

export default defineConfig({
  plugins: [
    react(),
    wasm(),
    topLevelAwait()
  ],
  server: {
    fs: {
      // 1. ADDED: This allows Vite to access the 'pkg' folder 
      // which sits one level above the 'src' folder.
      allow: ['..'] 
    }
  },
  optimizeDeps: {
    // Force Vite to completely ignore the opencascade library during pre-bundling
    exclude: ['opencascade.js']
  },
  build: {
    target: 'esnext',
  },
  // This helps handle the internal Wasm imports that are causing the "a" error
  resolve: {
    alias: {
      // If Vite looks for "a", tell it to look at a dummy empty module 
      // (This is a workaround for the OpenCascade internal mapping)
      "a": "opencascade.js/dist/opencascade.wasm.js" 
    }
  }
});