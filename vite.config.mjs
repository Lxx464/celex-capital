import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import seoPrerender from './scripts/seo-prerender.mjs';
import langSplit from './scripts/lang-split.mjs';
import bootHero from './scripts/boot-hero.mjs';

export default defineConfig({
  plugins: [tailwindcss(), react(), langSplit(), bootHero(), seoPrerender()],
  resolve: {
    // `@/…` → src/ — the alias shadcn, Magic UI and Aceternity components import from.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        csvHelp: fileURLToPath(new URL('./hilfe/portfolio-csv-import/index.html', import.meta.url)),
        helpTradeRepublic: fileURLToPath(new URL('./hilfe/trade-republic-depot-importieren/index.html', import.meta.url)),
        helpScalable: fileURLToPath(new URL('./hilfe/scalable-capital-depot-importieren/index.html', import.meta.url)),
        helpComdirect: fileURLToPath(new URL('./hilfe/comdirect-depot-importieren/index.html', import.meta.url)),
        helpConsorsbank: fileURLToPath(new URL('./hilfe/consorsbank-depot-importieren/index.html', import.meta.url)),
        helpSmartbroker: fileURLToPath(new URL('./hilfe/smartbroker-plus-depot-importieren/index.html', import.meta.url)),
        helpIbkr: fileURLToPath(new URL('./hilfe/interactive-brokers-depot-importieren/index.html', import.meta.url)),
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
    // three.js (lib/threeLog) is one ~900 kB chunk. It only loads after the
    // first interaction on capable devices, so it never blocks the first
    // paint; the limit sits just above it so a new oversized chunk still warns.
    chunkSizeWarningLimit: 950,
    cssTarget: ['chrome87', 'safari14', 'firefox78', 'edge88'],
  },
  server: {
    proxy: {
      '/yf1': {
        target: 'https://query1.finance.yahoo.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/yf1/, ''),
      },
      '/yf2': {
        target: 'https://query2.finance.yahoo.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/yf2/, ''),
      },
    },
  },
});
