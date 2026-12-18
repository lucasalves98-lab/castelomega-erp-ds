/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const src = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  plugins: [react()],
  // Rutas relativas: dist/ funciona servido desde cualquier carpeta
  // (lanzador portable de Windows, ver scripts/windows/).
  base: './',
  resolve: {
    alias: [
      { find: /^@ds$/, replacement: `${src}/index.ts` },
      { find: /^@ds\/(.*)$/, replacement: `${src}/$1` },
    ],
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
  },
});
