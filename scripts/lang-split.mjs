import { dictFor } from '../src/data/translations.js';

/**
 * One chunk per UI language (src/lib/i18n.js imports virtual:celex-lang/<lang>).
 * Build: each module is the merged dictionary as a JSON literal, so the
 * other languages never reach the visitor. Dev: the module imports the
 * source files, so edits to the translations hot-reload as before.
 * The built index.html gets <meta name="cx-lang-chunks"> with the chunk of
 * each language; public/boot.js preloads the visitor's one from it, in
 * parallel with the app chunk instead of after it.
 */
const PREFIX = 'virtual:celex-lang/';
const LANGS = ['de', 'en', 'zh'];

export default function langSplit() {
  let serve = false;
  return {
    name: 'celex-lang-split',
    configResolved(config) { serve = config.command === 'serve'; },
    resolveId(id) {
      if (id.startsWith(PREFIX) && LANGS.includes(id.slice(PREFIX.length))) return '\0' + id;
    },
    load(id) {
      if (!id.startsWith('\0' + PREFIX)) return;
      const lang = id.slice(PREFIX.length + 1);
      if (serve) return `import { dictFor } from '/src/data/translations.js';\nexport default dictFor(${JSON.stringify(lang)});`;
      // JSON.parse of a string literal parses faster than an object literal.
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(dictFor(lang)))});`;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const chunks = {};
        for (const file of Object.values(ctx.bundle)) {
          if (file.type === 'chunk' && file.facadeModuleId?.startsWith('\0' + PREFIX)) {
            chunks[file.facadeModuleId.slice(PREFIX.length + 1)] = '/' + file.fileName;
          }
        }
        if (Object.keys(chunks).length !== LANGS.length) return html;
        return html.replace('</head>', `<meta name="cx-lang-chunks" content='${JSON.stringify(chunks)}' />\n</head>`);
      },
    },
  };
}
