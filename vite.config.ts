import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

// base: GitHub Pages serves the site under /<repo>/
export default defineConfig({
  base: process.env.VITE_BASE ?? '/oltaya-gelme/',
  plugins: [preact()],
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    environment: 'node',
  },
});
