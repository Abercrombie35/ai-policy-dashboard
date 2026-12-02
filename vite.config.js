import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative asset paths, so the same build works at the site root and under a path such as
  // hrishikayshap.com/aipolicy/ (pages are hash routes, so only the asset paths depend on it).
  // The GitHub Pages workflow still passes its own --base.
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
});
