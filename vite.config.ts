import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// SETT is a local-first prototype — no backend, everything persists in IndexedDB.
export default defineConfig({
  plugins: [react()],
});
