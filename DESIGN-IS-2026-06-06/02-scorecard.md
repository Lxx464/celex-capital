# 02 — Scorecard

Scored by orchestrator from 01-evidence.md. All anchors reference that file.

---

1. **Good design is innovative — Score: 2/3**
   Evidence: The product introduces a genuinely novel privacy posture (full browser-local, nginx-proxied market data, no login) on top of conventional fintech patterns (tab nav, sortable table, donut chart).
   Justification: Refreshes existing patterns with a clear improvement over typical free portfolio tools, but no pattern is unrecognized across 5+ peer products — the affordances are all familiar; the posture is the differentiator.

2. **Good design makes a product useful — Score: 2/3**
   Evidence: Primary task (drop CSV → see dashboard) completes in 2 steps; upload screen is focused with no decoy actions. Adjacent surface adds friction: guide button appears twice (PortfolioTab.jsx:214, :254), 13 jargon labels create detours for the target user (non-technical private investor), and destructive actions lack confirmation dialogs (PortfolioTab.jsx:308, SettingsPanel.jsx:154).
   Justification: Primary task is well served, but adjacent surface consistently adds steps through jargon, duplicate controls, and irreversible actions without safety nets.

3. **Good design is aesthetic — Score: 1/3**
   Evidence: 13 CSS color variables exist but are violated in 10+ places with hardcoded values (style.css:398, 402–404, 409, 585, 815, 901, 995; SettingsPanel.jsx:156). No spacing token scale — all 24 spacing values are hardcoded px. No type scale — 14 font-size steps, all hardcoded px. Dark mode shows visible inconsistency: upload-zone hardcoded #1c1c1e ≠ --bg-sub #161617; news-card-new hardcoded #121214 ≠ --bg-sub #161617. `--fg-inactive` (#a1a1a6) on white = 2.55:1 contrast — visible failure on filter pills.
   Justification: The intended system is coherent and Apple-inspired, but 10+ orphan hardcoded values and the absence of spacing/type scales mean the system is not consistently applied — well beyond the ≤2 minor inconsistencies threshold for a score of 2.

4. **Good design makes a product understandable — Score: 1/3**
   Evidence: 13 jargon labels identified for a non-technical private investor audience: "P/L", "Unrealized P/L", "Performance Velocity", "Flush All Data", "ISIN Symbol Cache", "Ex-Date", "Live Terminal", "CSV Snapshot", "T&V Tag/Ges.", "Deep Dive". Typo in DE: "Allständen" (translations.js:55). `demo_exit_hint` renders as non-clickable span with arrow (PortfolioTab.jsx:243). Missing `auto` DE translation shows raw key "auto" in German UI (SettingsPanel.jsx:119).
   Justification: More than 3 controls/labels are unclear to the target user; jargon is systemic across portfolio, settings, and dividends views.

5. **Good design is unobtrusive — Score: 2/3**
   Evidence: No decorative elements or gradients; content-first layout with minimal chrome. Two always-on idle animations (`scroll` on ticker, `pulse-green` on live-dot) serve functional purpose (live data state signaling). No auto-appearing modals on first load.
   Justification: Chrome is quiet and recedes behind content; the two idle animations are functional rather than decorative, keeping the design closer to ground than figure.

6. **Good design is honest — Score: 1/3**
   Evidence: `faq_a2` (translations.js:98/239) states "completely without intermediary servers" while `privacy_s3_p` (translations.js:124) confirms requests ARE routed through a server-side nginx proxy — a verifiable factual contradiction within the same product. Three additional inflations: "securely" for unencrypted localStorage (faq_a1, translations.js:96), "quelloffen" unverifiable (faq_a3, translations.js:100), "20+ brokers" unsupported (drop_sub, translations.js:10). `flush_data` label implies all data is deleted but ISIN caches are excluded (PortfolioTab.jsx:173–176).
   Justification: Two or more inflations are present AND the FAQ/Privacy Policy contradiction constitutes a material false claim — two conditions for score 1 are met; not scoring 0 as this is a copy error rather than a deliberately deceptive commercial flow.

7. **Good design is long-lasting — Score: 2/3**
   Evidence: Apple-inspired institutional aesthetic with Geist typeface and clean token system has proven durability. No skeuomorphism, no fad gradients. Minor dated markers: Geist is a very current (2023–2024) Vercel typeface that could date the design within 3 years; "Performance Velocity" and "Live Terminal" labels carry 2023-era fintech startup voice.
   Justification: One or two dated markers — overall visual language is durable but two copy patterns read as trend-specific.

8. **Good design is thorough down to the last detail — Score: 1/3**
   Evidence: Empty and Loading states present. Error: PARTIAL — `live-dot--error` visual exists but NewsTab silently swallows fetch errors at lines 65 and 82 with empty `catch (e) {}`. Focus: PARTIAL — some inputs have `:focus` styles but no `:focus-visible` rules exist anywhere, leaving keyboard users with only native browser rings. Disabled: MISSING — no `disabled` attribute usage or `:disabled` CSS rules in any audited component.
   Justification: Three states are missing or rough (Error partial, Focus partial, Disabled missing) — consistent with score 1.

9. **Good design is environmentally friendly — Score: 2/3**
   Evidence: Initial JS estimated ~90–120 KB gzipped — within or near the <100 KB target. Dark mode is honored. No autoplay video. However, no `@media (prefers-reduced-motion: reduce)` rules found anywhere in style.css — 4 always-on or near-always-on animations (ticker scroll, pulse-green, pulse-orange, skeleton shimmer) run regardless of user accessibility preference.
   Justification: JS weight is excellent and dark mode is implemented; motion is not gated on the user's accessibility preference, which blocks score 3 and makes score 2 the right call.

10. **Good design is as little design as possible — Score: 1/3**
    Evidence: 14 dead items (unused imports, dead state, dead derived variable). BLUE_PALETTE array defined twice (AnalyseTab.jsx:9, AssetAllocationCard.jsx:11). `usePlatform` hook defined twice (NavTabs.jsx:6, PortfolioTab.jsx:17). Guide button duplicated with different styling (PortfolioTab.jsx:214, :254). Two "All" filter pills with same label, different axes creating cognitive ambiguity (NewsTab.jsx:139, :153).
    Justification: Five or more clearly removable elements (duplicated constants, dead state, duplicate controls) exist without contributing to the task — consistent with score 1.

---

## Total: 15/30

| # | Principle | Score |
|---|---|---|
| 1 | Innovative | 2 |
| 2 | Useful | 2 |
| 3 | Aesthetic | 1 |
| 4 | Understandable | 1 |
| 5 | Unobtrusive | 2 |
| 6 | Honest | 1 |
| 7 | Long-lasting | 2 |
| 8 | Thorough | 1 |
| 9 | Environmentally friendly | 2 |
| 10 | As little design as possible | 1 |
| | **Total** | **15/30** |
