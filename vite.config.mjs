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
        helpAll: fileURLToPath(new URL('./hilfe/index.html', import.meta.url)),
        helpEnAll: fileURLToPath(new URL('./en/help/index.html', import.meta.url)),
        csvHelp: fileURLToPath(new URL('./hilfe/portfolio-csv-import/index.html', import.meta.url)),
        helpTradeRepublic: fileURLToPath(new URL('./hilfe/trade-republic-depot-importieren/index.html', import.meta.url)),
        helpScalable: fileURLToPath(new URL('./hilfe/scalable-capital-depot-importieren/index.html', import.meta.url)),
        helpComdirect: fileURLToPath(new URL('./hilfe/comdirect-depot-importieren/index.html', import.meta.url)),
        helpConsorsbank: fileURLToPath(new URL('./hilfe/consorsbank-depot-importieren/index.html', import.meta.url)),
        helpSmartbroker: fileURLToPath(new URL('./hilfe/smartbroker-plus-depot-importieren/index.html', import.meta.url)),
        helpIbkr: fileURLToPath(new URL('./hilfe/interactive-brokers-depot-importieren/index.html', import.meta.url)),
        helpEnTradeRepublic: fileURLToPath(new URL('./en/help/import-trade-republic/index.html', import.meta.url)),
        helpEnScalable: fileURLToPath(new URL('./en/help/import-scalable-capital/index.html', import.meta.url)),
        helpEnComdirect: fileURLToPath(new URL('./en/help/import-comdirect/index.html', import.meta.url)),
        helpEnConsorsbank: fileURLToPath(new URL('./en/help/import-consorsbank/index.html', import.meta.url)),
        helpEnSmartbroker: fileURLToPath(new URL('./en/help/import-smartbroker-plus/index.html', import.meta.url)),
        helpEnIbkr: fileURLToPath(new URL('./en/help/import-interactive-brokers/index.html', import.meta.url)),
        helpEnPortfolioCsv: fileURLToPath(new URL('./en/help/import-portfolio-csv/index.html', import.meta.url)),
        calcAll: fileURLToPath(new URL('./rechner/index.html', import.meta.url)),
        calcAverage: fileURLToPath(new URL('./rechner/durchschnittskurs-rechner/index.html', import.meta.url)),
        calcDividends: fileURLToPath(new URL('./rechner/dividendenrechner/index.html', import.meta.url)),
        calcRebalancing: fileURLToPath(new URL('./rechner/rebalancing-rechner/index.html', import.meta.url)),
        calcSavings: fileURLToPath(new URL('./rechner/etf-sparplanrechner/index.html', import.meta.url)),
        calcAdvance: fileURLToPath(new URL('./rechner/vorabpauschale-rechner/index.html', import.meta.url)),
        calcEnAll: fileURLToPath(new URL('./en/calculators/index.html', import.meta.url)),
        calcEnAverage: fileURLToPath(new URL('./en/calculators/average-share-price/index.html', import.meta.url)),
        calcEnDividends: fileURLToPath(new URL('./en/calculators/dividend-income/index.html', import.meta.url)),
        calcEnRebalancing: fileURLToPath(new URL('./en/calculators/portfolio-rebalancing/index.html', import.meta.url)),
        calcEnSavings: fileURLToPath(new URL('./en/calculators/savings-plan/index.html', import.meta.url)),
        calcEnAdvance: fileURLToPath(new URL('./en/calculators/vorabpauschale/index.html', import.meta.url)),
        depots: fileURLToPath(new URL('./beispieldepots/index.html', import.meta.url)),
        depotsEn: fileURLToPath(new URL('./en/sample-portfolios/index.html', import.meta.url)),
        helpTradeRepublicCsv: fileURLToPath(new URL('./hilfe/trade-republic-csv-export/index.html', import.meta.url)),
        helpEnTradeRepublicCsv: fileURLToPath(new URL('./en/help/trade-republic-csv-export/index.html', import.meta.url)),
        parqet: fileURLToPath(new URL('./parqet-alternative/index.html', import.meta.url)),
        parqetEn: fileURLToPath(new URL('./en/parqet-alternative/index.html', import.meta.url)),
        noAccount: fileURLToPath(new URL('./depot-tracker-ohne-anmeldung/index.html', import.meta.url)),
        noAccountEn: fileURLToPath(new URL('./en/portfolio-tracker-without-account/index.html', import.meta.url)),
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
    // The app chunk is just under 800 kB; a new oversized chunk still warns.
    chunkSizeWarningLimit: 800,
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
