import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome120',
    minify: 'esbuild',
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve(rootDir, 'src/content/index.ts'),
      output: {
        format: 'iife',
        name: 'GeminiFoldersContent',
        entryFileNames: 'content.js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) return 'content.css';
          return 'assets/[name][extname]';
        },
        inlineDynamicImports: true
      }
    }
  }
});
