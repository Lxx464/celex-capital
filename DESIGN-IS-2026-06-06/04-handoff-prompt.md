# 04 — /make-plan Handoff

Copy-paste this prompt to start the design system implementation plan.

---

```
/make-plan Redesign Celex Tracker's design implementation layer. Current design scored 15/30 in a Dieter Rams audit with critical gaps in principles #3 Aesthetic, #4 Understandable, #8 Thorough, #9 Environmentally friendly, and #10 As little design as possible.

Verdict (from audit):
> Celex Tracker scores 15/30 — well below the REFINE threshold of 20 — driven by systemic failures in the implementation layer (no spacing/type token scales, 10+ hardcoded color violations, three missing UI states, no motion accessibility gating) and a load-bearing honesty failure (FAQ claim directly contradicts the Privacy Policy).

Why redesign and not refine: The failures are structural (no token scale for spacing or type), pervasive (10+ hardcoded color values violating the token system across style.css and components), and cross-cutting (jargon appears in portfolio, settings, dividends, and navigation). A REFINE pass would paper over the implementation — the right move is to build the missing foundation first as a formal design system, then migrate.

Preserve from current design:
- Color token vocabulary: 13 CSS custom properties in `:root` and `.dark` (style.css:1–58). Semantic names and values are correct; do not change them.
- Dark mode strategy: dual `@media (prefers-color-scheme: dark) { :root:not(.light) }` + `.dark` class approach is correct. The blocking inline script in index.html is correct.
- Primary task flow: CSV upload → dashboard in 2 steps. Do not add steps.
- Brand aesthetic: Apple-inspired, institutional, minimalist. No visual language changes — only implementation rigor.
- Component architecture: existing src/components/*.jsx split is reasonable; do not restructure.

Discard (structural patterns causing the failures):
- All hardcoded spacing px values (24 distinct values, no token system). Caused #3 Aesthetic failure.
- All hardcoded font-size px values (14 steps, no variable scale). Caused #3 Aesthetic failure.
- All hardcoded color values outside the token system: style.css:398, 402–404, 409, 585, 815, 901, 995 and SettingsPanel.jsx:156. Caused #3 Aesthetic and #7 Long-lasting failures.
- All jargon labels: "P/L", "Unrealized P/L", "Flush All Data", "Performance Velocity", "ISIN Symbol Cache", "Live Terminal", "Ex-Date", "CSV Snapshot", "T&V Tag", "T&V Ges.", "Deep Dive", "Divid." (nav). Caused #4 Understandable failure.
- The FAQ "no intermediary servers" claim (translations.js:98/239) which contradicts the Privacy Policy (translations.js:124). Caused #6 Honest failure.

Top 5 moves from the audit (execute in this priority order):

1. #3 Aesthetic — Spacing + Type token scale: Add 8 spacing custom properties (--space-1: 2px through --space-8: 48px, with --space-4: 12px, --space-5: 16px, --space-6: 24px as the core cluster) and 7 type-size custom properties (--text-xs: 11px through --text-3xl: 32px) to :root in style.css. Migrate every hardcoded spacing and font-size value in style.css to these tokens. Evidence: 01-evidence.md → Visual Evidence → Spacing/Type Scale (24 hardcoded spacing values, 14 hardcoded font-size values).

2. #3 Aesthetic / Token Integrity — Replace hardcoded colors: Replace every hardcoded color value outside the token system with the correct CSS variable. Key fixes: style.css:398 `#f5f5f7` → `var(--bg-sub)`; style.css:402 `#1c1c1e` → `var(--bg-sub)` (dark mode — this also fixes the dark mode visual inconsistency); style.css:901 `#121214` → `var(--bg-sub)` (dark mode); style.css:409 `#666666` → `var(--fg-mute)`; style.css:995 `#f5a623` → add `--warning: #f5a623` token and use it; SettingsPanel.jsx:156 inline style → CSS class using `var(--red)`. Evidence: 01-evidence.md → Visual Evidence → Distinct Color Count.

3. #8 Thorough + #9 Environmental — States + Motion: (a) Add `:focus-visible` ring to ALL interactive elements as a single rule: `*:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; border-radius: var(--radius-sm); }` in style.css. (b) Add `:disabled` pattern: `[disabled], .is-disabled { opacity: 0.4; pointer-events: none; cursor: not-allowed; }`. (c) Add `@media (prefers-reduced-motion: reduce)` block in style.css that sets `animation: none; transition: none;` for `.ticker__track`, `.live-dot--ok`, `.live-dot--loading`. (d) Add visible error UI to NewsTab for fetch failures — replace empty `catch (e) {}` at NewsTab.jsx:65 and :82 with `setError(e.message)` and render an error state div. Evidence: 01-evidence.md → Visual Evidence → States checklist; Weight & Friction → Animation count.

4. #6 Honest + #4 Understandable — Copy fixes: (a) Rewrite `faq_a2` in both DE and EN to truthfully describe the nginx proxy (align with privacy_s3_p, translations.js:124). (b) Replace jargon labels in translations.js: `unrealized_pnl` → "Offener Gewinn/Verlust" / "Open Gain / Loss"; `flush_data` → "Alle Daten löschen" / "Delete All Data"; `perf_velocity` → remove the word "Velocity" or replace with "Portfolio-Verlauf" / "Portfolio History"; `isin_cache` → "Ticker-Suche" / "Ticker Lookup Cache"; `live_terminal` → "Live-Kurse" / "Live Prices". (c) Add `auto: '🌓 System'` to DE locale in translations.js (currently missing — SettingsPanel.jsx:119 shows raw key "auto" in German). (d) Fix typo `all_positions` DE from "Allständen" to "Alle Positionen" (translations.js:55). (e) Add a confirmation step before `clear()` in PortfolioTab.jsx:308 and `onClearAll()` in SettingsPanel.jsx:154 — a simple `window.confirm()` or an inline confirmation UI is sufficient. Evidence: 01-evidence.md → Copy & Honesty Evidence.

5. #10 As little design as possible — Code deduplication: (a) Extract `BLUE_PALETTE` from AnalyseTab.jsx:9 and AssetAllocationCard.jsx:11 into src/lib/palette.js and import from both. (b) Extract `usePlatform` from NavTabs.jsx:6–20 and PortfolioTab.jsx:17–24 into src/lib/usePlatform.js and import from both. (c) Remove 10 dead imports: `HoldingCard`, `resetCrumb`, `fetchLiveForHolding`, `Copyright` (PortfolioTab.jsx), `eur` from PortfolioTab.jsx, PortfolioManagerPanel.jsx, HoldingRow.jsx, HoldingCard.jsx, AssetAllocationCard.jsx, DividendenTab.jsx. (d) Remove dead state: `expandedId` (PortfolioTab.jsx:160), `countries` (AnalyseTab.jsx:14). (e) Consolidate the two Guide trigger buttons (PortfolioTab.jsx:214 and :254) to call a shared `onOpenGuide` prop consistently. Evidence: 01-evidence.md → Structural Evidence → Repeated Patterns, Dead Items.

Redesign principles in priority order:
1. #3 Aesthetic — spacing/type/color obey a single visible system with zero orphan values
2. #8 Thorough — empty/loading/error/success/focus/disabled all present and considered
3. #4 Understandable — every label readable by a non-technical private investor without a tooltip
4. #6 Honest — every claim in the UI maps 1:1 to actual behavior (FAQ ↔ Privacy Policy coherent)
5. #9 Environmentally friendly — all motion gated on prefers-reduced-motion

Deliverables for the plan:
- New design token spec: spacing scale (8 steps), type scale (7 steps), complete color token coverage (zero hardcoded values outside :root/.dark)
- Per-move: target files, exact change, verification step
- States library: :focus-visible, :disabled, error UI for NewsTab
- Motion policy: which animations gate on prefers-reduced-motion and how
- Copy changelog: before/after for every jargon label and the FAQ rewrite
- Regression checklist for principles that already scored well (#1 Innovative, #2 Useful, #5 Unobtrusive, #7 Long-lasting) to confirm they survive the changes

Anti-patterns to guard against:
- Porting old hardcoded values under new token names (check that actual px values cluster correctly)
- Removing `--fg-mute` from secondary text where it passes WCAG (dark mode: 6.16:1 — keep it; light mode: 3.41:1 — acceptable for large/label text but not body text)
- Redesigning the visual language rather than the implementation (brand direction is preserved)
- Keeping both old and new implementations behind a flag — just change the code
- Adding features during this pass — this is a design system foundation pass only
```
