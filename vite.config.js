import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative asset paths by default, so a local build works at any address. The Vercel build
  // uses --base=/aipolicy/ (vercel.json), which works both at the project's own address and
  // behind hrishikayshap.com/aipolicy, where Next.js drops the trailing slash; vercel.json maps
  // /aipolicy/... back to the files. The GitHub Pages workflow passes its own --base.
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
