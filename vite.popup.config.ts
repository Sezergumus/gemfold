import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: resolve(rootDir, 'src/popup'),
  base: './',
  publicDir: false,
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: false,
    target: 'chrome120',
    minify: 'esbuild',
    rollupOptions: {
      input: resolve(rootDir, 'src/popup/popup.html'),
      output: {
        entryFileNames: 'popup.js',
        chunkFileNames: 'popup-[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) return 'popup.css';
          return 'assets/[name][extname]';
        }
      }
    }
  }
});
