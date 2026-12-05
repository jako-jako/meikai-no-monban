import { defineConfig } from 'vite';

// GitHub Pages serves this repository under /meikai-no-monban/.
export default defineConfig({
  base: '/meikai-no-monban/',
  build: { target: 'es2020' },
});
