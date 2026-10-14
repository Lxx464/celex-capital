import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Emits /version.json for the Celex Strategy portfolio, which shows each app's live
 * version: the newest changelog entry's version, date and first English line.
 * Served cross-origin by deploy/nginx.conf. Not shown anywhere in this app.
 */
function versionJson() {
  return {
    name: 'celex-version-json',
    apply: 'build',
    async generateBundle() {
      const { APP_VERSION, CHANGELOG } = await import('./src/data/changelog.js');
      const latest = CHANGELOG[0] ?? {};
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({
          version: `v${APP_VERSION}`,
          updated: latest.date ?? null,
          latest: latest.changes?.en?.[0] ?? null,
        }),
      });
    },
  };
}

export default defineConfig({
  plugins: [tailwindcss(), react(), versionJson()],
  resolve: {
    // `@/…` → src/ — the alias shadcn, Magic UI and Aceternity components import from.
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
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
