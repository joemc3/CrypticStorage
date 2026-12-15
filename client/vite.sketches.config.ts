/**
 * Concept sketches only (`make sketches`). Its own root and entry, so the production build
 * (vite.config.ts, index.html) never includes them. Made-up data; no API proxy, no server.
 */
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import base from './tailwind.config.js';

export default defineConfig({
  root: path.resolve(__dirname, 'sketches'),
  // Its own dependency cache, so running it beside `make dev-web` does not make either re-optimise.
  cacheDir: path.resolve(__dirname, 'node_modules/.vite-sketches'),
  plugins: [react()],
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          ...base,
          content: [path.resolve(__dirname, 'src/**/*.{ts,tsx}'), path.resolve(__dirname, 'sketches/**/*.{ts,tsx,html}')],
        }),
        autoprefixer(),
      ],
    },
  },
  server: { port: 3200, strictPort: true, host: '127.0.0.1' },
  preview: { port: 3200, strictPort: true, host: '127.0.0.1' },
});
