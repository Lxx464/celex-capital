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
 * copy of the hero into index.html: the app shell and the hero, built from
 * the same class names, so the bundled stylesheet (render-blocking anyway) lays it
 * out exactly where React will put it. One <template> per language holds the strings, taken from
 * data/translations.js at build time. public/boot.js picks the visitor's
 * language before the first paint, and only on the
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

/** Intro of LandingHero in one language. */
export function heroCopy(lang) {
  const d = dictFor(lang);
  const t = k => esc(d[k] || k);
  return `<div class="lp-hero__copy"><p class="lp-hero__eyebrow"><span class="lp-hero__dot"></span>${t('landing_eyebrow')}</p>`
    + `<p class="lp-hero__title">${t('hero_title')} <em>${t('hero_title_em')}</em></p>`
    + `<p class="lp-hero__sub">${t('hero_sub')}</p>`
    + `<div class="lp-hero__actions"><button type="button" tabindex="-1" class="button button--lg button--primary">${PLAY}<span>${t('demo_load')}</span></button>`
    + `<button type="button" tabindex="-1" class="button button--lg button--secondary">${ARROW_DOWN}<span>${t('landing_start')}</span></button></div>`
    + `<ul class="landing-proof" aria-label="${t('proof_label')}"><li><a class="landing-proof__link" tabindex="-1" href="${REPO_URL}">${GITHUB}<span>${t('proof_oss')}<span class="landing-proof__more"> ${t('proof_oss_where')}</span></span>${ARROW_UP_RIGHT}<span class="sr-only">${t('opens_new_tab')}</span></a></li>`
    + `<li>${SHIELD}<span><span class="landing-proof__more">${t('proof_free')} </span>${t('proof_local')}</span></li></ul></div>`
    + heroShot(lang, t);
}

const SHOT_SIZES = '600px';
const PHONE_SIZES = '92vw';
const PHONE = '(max-width: 559px)';
const shotSet = (lang, ext) => ['724', '1448'].map(w => `/landing/hero-chart-${lang}-${w}.${ext} ${w}w`).join(', ');
const phoneSet = (lang, ext) => ['716', '1074'].map(w => `/landing/hero-chart-phone-${lang}-${w}.${ext} ${w}w`).join(', ');

/**
 * The start picture is the largest thing on the start page, but the browser
 * only learns of it once boot.js has filled the template. This link starts
 * it with the HTML (1.65 s to 1.41 s LCP on a slow phone connection).
 * German here, English on /en; seo-prerender.mjs drops it on every other page.
 * The language chunk is not listed: boot.js already asks for it, and naming
 * it here made the picture later without making the app faster.
 */
export const shotPreload = lang => `<link rel="preload" as="image" type="image/avif" fetchpriority="high" media="${PHONE}" imagesrcset="${phoneSet(lang, 'avif')}" imagesizes="${PHONE_SIZES}">\n`
  + `<link rel="preload" as="image" type="image/avif" fetchpriority="high" media="(min-width: 559.02px)" imagesrcset="${shotSet(lang, 'avif')}" imagesizes="${SHOT_SIZES}">\n`;

/** components/landing/HeroShot.jsx, same files and sizes, so the browser
 *  starts the picture before the JavaScript and React reuses it. */
function heroShot(lang, t) {
  return `<figure class="lp-hero__shot" aria-label="${t('hero_shot_label')}"><picture>`
    + ['avif', 'webp'].map(ext => `<source media="${PHONE}" type="image/${ext}" srcset="${phoneSet(lang, ext)}" sizes="${PHONE_SIZES}" width="358" height="430">`).join('')
    + `<source type="image/avif" srcset="${shotSet(lang, 'avif')}" sizes="${SHOT_SIZES}">`
    + `<img class="lp-hero__shot-img" src="/landing/hero-chart-${lang}-1448.webp" srcset="${shotSet(lang, 'webp')}" sizes="${SHOT_SIZES}" width="724" height="640" alt="${t('hero_shot_alt')}" decoding="async">`
    + `</picture><figcaption class="lp-hero__shot-note">${t('landing_sample')}</figcaption></figure>`;
}

/** The shell around it; boot.js moves the chosen template into [data-boot-copy]. */
export function bootMarkup() {
  const templates = LANGS.map(l => `<template data-boot-lang="${l}">${heroCopy(l)}</template>`).join('\n');
  return `<div id="cx-boot" hidden aria-hidden="true" inert>
<div class="app-shell app-shell--overview"><div class="app-shell__sidebar"><nav class="sidebar"></nav></div>
<div class="app-shell__main"><header class="contextbar"><span class="contextbar__brand"><img class="sidebar__logo" src="/celex-mark.svg?v=brand1" width="20" height="20" alt="">Celex Tracker</span></header><div class="app-shell__scroll"><main class="app-shell__inner"><div class="s-import">
<section class="lp-hero"><div class="lp-hero__stage" data-boot-copy></div></section>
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
      out = out.replace('<link rel="preload"', shotPreload('de') + '<link rel="preload"');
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
