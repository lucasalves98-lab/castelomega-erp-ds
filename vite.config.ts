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
    rolldownOptions: {
      output: {
        // La preview carga los 38 componentes a la vez: se separan las librerías
        // de terceros en chunks propios (cacheables y < 500 kB) en lugar de
        // subir el umbral del aviso.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'vendor-phosphor', test: /node_modules[\\/]@phosphor-icons[\\/]/, priority: 20 },
            { name: 'vendor-base-ui', test: /node_modules[\\/](@base-ui|@floating-ui|reselect|use-sync-external-store|tabbable)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    css: false,
  },
});
