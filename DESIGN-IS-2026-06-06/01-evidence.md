# 01 — Evidence (consolidated from 4 subagents)

All findings marked INFERRED where no running instance was available.

---

## Structural Evidence

**Total interactive elements: 72+ static** (NavTabs 8, PortfolioTab 7, PortfolioManagerPanel 4+N, AnalyseTab 3, AssetAllocationCard 7, NewsTab 5+N, SettingsPanel 19, GuidePanel 5+N). DividendenTab: 0.

**Max nesting depth: 25 levels**
App → LangCtx.Provider → CurrencyCtx.Provider → PrivacyCtx.Provider → div.app-root → div.app-main → ErrorBoundary → div.animate-slide → PortfolioTab → div.dashboard → div.shell → div.dashboard-grid → div.overview-left → div.card → PortfolioManagerPanel → div.portfolio-manager → div.pm-table-wrap → table → tbody → tr.pm-row → td → div.pm-pnl → div.pm-pnl__sub → span → ClickToCopy

**Repeated patterns (7 found):**
- A. Panel open/close: SettingsPanel.jsx:11,15 + GuidePanel.jsx:79,84
- B. Guide trigger button: PortfolioTab.jsx:214 (upload screen) + PortfolioTab.jsx:254 (dashboard)
- C. "All" filter pill with same label, different axis: NewsTab.jsx:139 + NewsTab.jsx:153
- D. `usePlatform` hook defined twice: NavTabs.jsx:6–20 + PortfolioTab.jsx:17–24
- E. `BLUE_PALETTE` array defined twice: AnalyseTab.jsx:9 + AssetAllocationCard.jsx:11
- F. Segmented-control: PortfolioManagerPanel.jsx:48, GuidePanel.jsx:88, SettingsPanel.jsx:23/50/67/85/118, AnalyseTab.jsx:109
- G. `pm-table/pm-th/pm-td` structure used for two data domains: PortfolioManagerPanel.jsx:66 + DividendenTab.jsx:159

**Dead items (14 found):**
- Unused imports: `HoldingCard` (PortfolioTab.jsx:8), `resetCrumb` (PortfolioTab.jsx:5), `fetchLiveForHolding` (PortfolioTab.jsx:5), `eur` (PortfolioTab.jsx:6, PortfolioManagerPanel.jsx:4, HoldingRow.jsx:3, HoldingCard.jsx:2, AssetAllocationCard.jsx:3, DividendenTab.jsx:4), `Copyright` (PortfolioTab.jsx:11)
- Dead state: `expandedId` (PortfolioTab.jsx:160), `pullY` (PortfolioTab.jsx:158 — set but never rendered), `countries` (AnalyseTab.jsx:14 — set but never read in render)
- Dead derived variable: `isDesktop` (PortfolioTab.jsx:31)

---

## Visual Evidence (INFERRED)

**Spacing scale:** No CSS custom property spacing scale exists. Only `--radius-lg: 24px`, `--radius-md: 16px`, `--radius-sm: 10px` are tokenized. All spacing values are hardcoded. Distinct values observed: `2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 60, 80, 100px`. Frequent cluster: 8, 12, 16, 20, 24, 32, 40, 48px.

**Type scale:** No CSS custom property type scale. 14 distinct hardcoded font-size values in px: `10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 32px`. All hardcoded.

**Color tokens:** 13 CSS variables in `:root`. 11+ additional hardcoded color values found outside the token system:
- style.css:398 — `.upload-zone { background: #f5f5f7 }` (duplicates `--bg-sub` but hardcoded)
- style.css:402 — `.dark .upload-zone { background: #1c1c1e }` (≠ dark `--bg-sub: #161617`)
- style.css:403 — `.upload-zone:hover { background: #fafafa }` (no token)
- style.css:404 — `.dark .upload-zone:hover { background: #2c2c2e }` (no token)
- style.css:409 — `.upload-zone__subhint { color: #666666 }` (no token)
- style.css:585 — `.s-toggle__knob { background: #ffffff }` (no token)
- style.css:815 — `.adr-fill { background: #000 }` (no token)
- style.css:901 — `.dark .news-card-new { background: #121214 }` (≠ dark `--bg-sub: #161617`)
- style.css:995 — `.live-dot--loading { background: #f5a623 }` (amber, no token)
- SettingsPanel.jsx:156 — `borderColor: 'rgba(192,57,43,0.2)'` (inline style, no token)

**Lowest contrast (INFERRED):**
- `--fg-inactive` (#a1a1a6) on `--bg` (#ffffff): **~2.55:1** — fails WCAG AA (4.5:1 required). Used on filter pills (style.css:1071, 1085) and placeholders.
- `--fg-mute` (#86868b) on `--bg` (#ffffff): **~3.41:1** — fails WCAG AA for normal text. Used on `.nav__link`, `.faq-answer`, `.s-hint` (extensive use).

**States checklist (INFERRED):**
- Empty: PRESENT — NewsTab.jsx:117, PortfolioTab.jsx:182
- Loading: PRESENT — NewsTab.jsx:111, PortfolioTab.jsx:45, style.css:992–997 (pulse animation), style.css:1133–1135 (skeleton)
- Error: PARTIAL — `setLiveStatus('error')` exists (PortfolioTab.jsx:112) and `.live-dot--error` (style.css:998), but NewsTab silently swallows fetch errors at lines 65 and 82 (`catch (e) {}`). No full error message UI found.
- Success: PRESENT — `setLiveStatus('ok')` (PortfolioTab.jsx:104), `.live-dot--ok` pulse (style.css:990)
- Focus: PARTIAL — `.pm-search:focus` (style.css:266) and `.search-input:focus` (style.css:664). No `:focus-visible` rules anywhere. All other interactive elements rely on native browser focus ring only.
- Disabled: MISSING — no `disabled` attribute usage, no `:disabled` CSS rules, no `.is-disabled` pattern in audited files.

**Dark mode:** Dual strategy (`@media prefers-color-scheme: dark` + `.dark` class). 13 variables differ; `--fg-mute` identical in both modes. Hardcoded dark overrides inconsistent with token values (upload-zone #1c1c1e vs token #161617; news-card-new #121214 vs token #161617).

---

## Copy & Honesty Evidence

**Total translation keys:** ~185 DE / ~186 EN / ~186 ZH across 18 categories.

**Flagged inflations (4):**
1. `faq_a3` DE (translations.js:100) — "quelloffen" (open-source) — unverifiable claim; EN version says only "open" (ambiguous)
2. `drop_sub` (translations.js:10/150) — "Supports 20+ brokers" — only ~9 named; no backing in codebase
3. `faq_a2` (translations.js:98/239) — "completely without intermediary servers" — **directly contradicts** `privacy_s3_p` (translations.js:124) which confirms the nginx proxy routes requests server-side
4. `faq_a1` (translations.js:96/237) — "securely in your browser's local storage" — localStorage has no encryption; "securely" is unsupported

**Flagged dark-pattern-adjacent behaviors (2):**
1. `flush_data` button (PortfolioTab.jsx:308) — calls `clear()` directly with no confirmation; irreversible
2. Delete Portfolio in settings (SettingsPanel.jsx:154) — calls `onClearAll()` directly with no confirmation; labelled "Permanently clear all position data" in hint but no dialog

**Flagged jargon (13 items):** "P/L", "Unrealized P/L", "Performance Velocity", "Flush All Data", "ISIN Symbol Cache", "Ex-Date", "Deep Dive", "Live Terminal", "CSV Snapshot", "T&V Tag", "T&V Ges.", "col_pnl_day"/"col_pnl_total", "Divid." (nav abbreviation). See Copy subagent report for file:line detail.

**Typo:** `all_positions` DE value is "Allständen" (not a real German word) — translations.js:55.

**Missing translation (1):** `auto` key absent in DE locale. All three themes render in SettingsPanel.jsx:119 via `t('auto')`, which returns the raw key string "auto" in German UI. EN: translations.js:173, ZH: translations.js:314.

**Label→behavior mismatches (3):**
1. `flush_data` deletes less than "all data" — ISIN caches (`isin_*` keys) excluded from `clear()` at PortfolioTab.jsx:173–176
2. `delete_portfolio` section heading vs `delete_data_btn` button: same action (`onClearAll`), two different scope descriptions in same visual unit (SettingsPanel.jsx:151–160)
3. `demo_exit_hint` renders as non-clickable `<span>` with left-arrow (PortfolioTab.jsx:243) — implies navigation but does nothing on click

**Hardcoded strings bypassing i18n (6):** "Terminal v2.4" (PortfolioTab.jsx:305), "Toggle Privacy Mode" aria-label (NavTabs.jsx:69), "Settings" aria-label (NavTabs.jsx:77), "Close" aria-label (SettingsPanel.jsx:15), "© {year} Celex Strategy. All rights reserved." (Copyright.jsx:11), currency/interval button labels (SettingsPanel.jsx:54,57,68).

---

## Weight & Friction Evidence

**Initial JS: ~90–120 KB gzipped (ESTIMATED)** — React 18 ~45KB + Radix accordion ~12–15KB + lucide-react (tree-shaken) ~3–8KB + app code ~30–50KB. No code-splitting configured (vite.config.js has no `build.rollupOptions` or dynamic imports).

**Network requests on portfolio load:**
- Static on page load: 5–6 (Umami script, Google Fonts CSS, ~3–4 font woff2 files)
- Dynamic after holdings load: 2N–3N per holding (ISIN lookup + price chart + dividend history). Yahoo Finance proxied via nginx — browser sees same-origin requests.

**Time-to-interactive: ~0.8–1.5s fast connection; 2–4s slow 3G (ESTIMATED)**

**Idle animations (4 always-on or near-always-on):**
- `scroll` on `.ticker__track` (style.css:208) — infinite, runs whenever ticker is enabled
- `pulse-green` on `.live-dot--ok` (style.css:992) — `3s infinite`, after data loads
- `pulse-orange` on `.live-dot--loading` (style.css:996) — `1s infinite`, while loading
- `appleSlideUp`/`appleFadeIn` — one-shot on mount
- Total `@keyframes` defined: 16

**No `@media (prefers-reduced-motion: reduce)` rules found anywhere in style.css.** All animations run regardless of user accessibility preference.

**Auto-appearing modals/banners on first load: 0** (SettingsPanel, GuidePanel, LegalModal all start closed). Demo banner appears only on `/demo` route.

**External domains (5 browser-visible):** `cloud.umami.is`, `fonts.googleapis.com`, `fonts.gstatic.com`, `www.google.com/s2/favicons`, `logo.clearbit.com`.
