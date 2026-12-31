/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { sharePreview } from './src/lib/brand/shareTags.js';
import { siteHeadersFile } from './src/lib/security/siteHeaders.js';

// Supported browsers (react.md): keep in step with "browserslist" in package.json.
const BROWSER_TARGET = ['chrome111', 'edge111', 'firefox128', 'safari16.4'];

export default defineConfig({
  plugins: [react(), tailwindcss(), sharePreview(), siteHeadersFile()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: BROWSER_TARGET,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: true,
    restoreMocks: true,
    // Page tests click and type through whole forms; with every file running in
    // parallel the longest take over 5s (Vitest's default limit).
    testTimeout: 15000,
    include: ['src/**/*.test.{js,jsx}'],
    env: { VITE_API_URL: 'http://localhost:8000/api/v1' },
  },
});
