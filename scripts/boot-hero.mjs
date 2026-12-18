import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dictFor } from '../src/data/translations.js';
import { GITHUB_MARK_PATH, REPO_URL } from '../src/components/landing/githubMark.js';

/**
 * Start-page text before the JavaScript (v119).
 *
 * The start page used to show the logo splash until React had downloaded,
 * parsed and rendered (≈ 89 % of the mobile LCP). This plugin puts a static
 * copy of the hero's first screen into index.html: the app shell and the
 * hero masthead and intro, built from the same class names, so the bundled
 * stylesheet (render-blocking anyway) lays it out exactly where React will
 * put it. One <template> per language holds the strings, taken from
 * data/translations.js at build time. public/boot.js picks the visitor's
 * language and the hero layout before the first paint, and only on the
 * start page of a visitor without a saved portfolio; everyone else keeps
 * the splash. main.jsx removes the copy once React has painted.
 *
 * The copy is inert and aria-hidden: React's page is the one people use.
 * tests/boot-hero.spec.js keeps its geometry equal to the real hero.
 */
const LANGS = ['de', 'en', 'zh'];
const KEYS = ['landing_eyebrow', 'hero_title', 'hero_title_em', 'hero_sub', 'landing_start', 'demo_load', 'proof_label', 'proof_oss', 'proof_oss_where', 'opens_new_tab', 'proof_free', 'proof_local', 'hero_shot_label', 'hero_shot_alt', 'landing_sample'];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The lucide glyphs the hero shows, so text and buttons keep their width.
const icon = (size, paths) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ARROW_DOWN = icon(14, '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>');
const PLAY = icon(14, '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>');
const ARROW_UP_RIGHT = icon(12, '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>');
// Same mark as components/landing/ProofLine.jsx.
const GITHUB = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="${GITHUB_MARK_PATH}"/></svg>`;
const SHIELD = icon(14, '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>');

/** Intro of SculptureHero in one language. */
export function heroCopy(lang) {
  const d = dictFor(lang);
  const t = k => esc(d[k] || k);
  return `<div class="sculpture__copy"><p class="sculpture__eyebrow"><span class="sculpture__dot"></span>${t('landing_eyebrow')}</p>`
    + `<p class="sculpture__title">${t('hero_title')} <em>${t('hero_title_em')}</em></p>`
    + `<p class="sculpture__sub">${t('hero_sub')}</p>`
    + `<div class="sculpture__actions"><button type="button" tabindex="-1" class="button button--lg button--primary">${PLAY}<span>${t('demo_load')}</span></button>`
    + `<button type="button" tabindex="-1" class="button button--lg button--secondary">${ARROW_DOWN}<span>${t('landing_start')}</span></button></div>`
    + `<ul class="landing-proof" aria-label="${t('proof_label')}"><li><a class="landing-proof__link" tabindex="-1" href="${REPO_URL}">${GITHUB}<span>${t('proof_oss')}<span class="landing-proof__more"> ${t('proof_oss_where')}</span></span>${ARROW_UP_RIGHT}<span class="sr-only">${t('opens_new_tab')}</span></a></li>`
    + `<li>${SHIELD}<span><span class="landing-proof__more">${t('proof_free')} </span>${t('proof_local')}</span></li></ul></div>`
    + heroShot(lang, t);
}

/** components/landing/HeroShot.jsx, same files and sizes, so the browser
 *  starts the picture before the JavaScript and React reuses it. */
function heroShot(lang, t) {
  const shot = `/landing/demo-overview-${lang}`;
  const sizes = '(max-width: 899px) 92vw, min(560px, 40vw)';
  return `<figure class="sculpture__shot" aria-label="${t('hero_shot_label')}"><div class="sculpture__shot-frame"><picture>`
    + `<source type="image/avif" srcset="${shot}-720.avif 720w, ${shot}-1200.avif 1200w" sizes="${sizes}">`
    + `<img class="sculpture__shot-img" src="${shot}-1200.webp" srcset="${shot}-720.webp 720w, ${shot}-1200.webp 1200w" sizes="${sizes}" width="1200" height="1417" alt="${t('hero_shot_alt')}" decoding="async">`
    + `</picture><figcaption class="sculpture__shot-tag">${t('landing_sample')}</figcaption></div></figure>`;
}

/** The shell around it; boot.js moves the chosen template into [data-boot-copy]. */
export function bootMarkup() {
  const templates = LANGS.map(l => `<template data-boot-lang="${l}">${heroCopy(l)}</template>`).join('\n');
  // The tape keeps its height (one label line, a row of chips) so the
  // intro centres between masthead and tape as it does in the app.
  const tape = `<div class="sculpture__tape-wrap"><p class="sculpture__tape-label">&nbsp;<span class="num">0</span><span class="sculpture__tape-hint">&nbsp;</span></p><div class="sculpture__tape">${'<span class="sculpture__chip"><span class="sculpture__chip-bar"></span><span class="sculpture__chip-name">&nbsp;</span> <span class="sculpture__chip-weight num">0</span></span>'.repeat(8)}</div></div>`;
  return `<div id="cx-boot" hidden aria-hidden="true" inert>
<div class="app-shell app-shell--overview"><div class="app-shell__sidebar"><nav class="sidebar"></nav></div>
<div class="app-shell__main"><header class="contextbar"></header><div class="app-shell__scroll"><main class="app-shell__inner"><div class="s-import">
<section class="sculpture sculpture--stack" data-phase="0"><div class="sculpture__track"><div class="sculpture__stage" data-boot-copy>${tape}</div></div></section>
</div></main></div></div>
<div class="app-shell__status"><div class="statusbar"></div></div><nav class="mobilenav"></nav></div>
${templates}
</div>`;
}

const hashOf = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 10);

export default function bootHero() {
  let root = process.cwd(), build = false;
  return {
    name: 'celex-boot-hero',
    configResolved(config) { root = config.root; build = config.command === 'build'; },
    transformIndexHtml(html, ctx) {
      // Only the app's index.html; the CSV help page has no hero.
      if (!html.includes('<!-- cx-boot -->')) return html;
      let out = html.replace('<!-- cx-boot -->', bootMarkup());
      if (build) {
        // Unhashed public files get a content version, so the service
        // worker's cache-first copy never outlives a change (public/sw.js).
        for (const name of ['critical.css', 'boot.js']) {
          const v = hashOf(path.join(root, 'public', name));
          out = out.replace(new RegExp(`"/${name.replace('.', '\\.')}"`, 'g'), `"/${name}?v=${v}"`);
        }
      }
      return out;
    },
  };
}
