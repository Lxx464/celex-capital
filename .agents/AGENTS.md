# Agent Behavior & Project Rules — Celex Strategy Tracker

This document defines the rules, style guidelines, behavioral constraints, and verification procedures for AI agents (including Antigravity and other pair programmers) working in this workspace.

---

## 🧭 Core Principles

1. **Surgical Modifications**
   * Edit only what is necessary to accomplish the task. Do not rewrite, reformat, or restructure code blocks that are unaffected.
   * Maintain documentation integrity. Do not touch or modify existing code comments or docstrings unless requested or directly invalidated by your change.

2. **Privacy First (Core Philosophy)**
   * The Celex Tracker runs entirely client-side. No user data (CSV contents, portfolio holdings, settings) should ever leave the browser or be transmitted to any backend.
   * Any component showing balance values, stock values, transaction costs, payouts, or gain/loss metrics must use the `data-private` attribute to ensure it is blurred when Privacy Mode is activated.
     ```jsx
     <span data-private>{formatCurrency(value)}</span>
     ```

3. **No External Libraries**
   * Do not install or add any new npm packages to `package.json` without explicit confirmation. If a new UI feature or logic is needed, build it natively or use existing dependencies (like `Radix UI` and `Lucide React`).

---

## 🎨 Design System & Styling Rules

1. **Single Source of Truth**
   * All styles must reside in [style.css](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/style.css).
   * **Do not use TailwindCSS**, CSS Modules, or inline React styles (except for dynamic inline calculations like CSS variables, rotations, or transforms).

2. **Design Tokens & CSS Variables**
   * Never hardcode hex codes or raw color values in React or CSS files. Use the existing CSS variables declared in `:root` (e.g., `--bg-base`, `--surface-card`, `--signal`, `--up`, `--down`).
   * Light theme is defined under the `.light` wrapper class override. Ensure components transition cleanly when toggled.

3. **Typography & Layout Alignment**
   * Financial metrics, quantity numbers, and tickers must use `Geist Mono` or monospace fonts to ensure clean alignment (`font-variant-numeric: tabular-nums`).
   * UI components must align to the premium, clean iOS-style design with subtle card hover scales (`cx-card--interactive`), background glassmorphism overlays (`backdrop-filter: blur(24px)`), and thin hairline borders.

---

## 🌐 Localization & i18n Rules

1. **No Hardcoded Texts**
   * All user-facing strings must be localized. Never insert plaintext strings directly in JSX files.
2. **Translation Key Mapping**
   * Every string must be mapped in [src/lib/translations.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/translations.js) under both German (`de`) and English (`en`) keys.
3. **Usage Pattern**
   * Access translations using the `mkT` hook context helper:
     ```jsx
     import { mkT } from '../lib/translations';
     // ...
     const t = mkT(lang);
     return <div>{t('your_translation_key')}</div>;
     ```

---

## 📡 API & Broker CSV Parsing Rules

1. **Yahoo Finance Proxies**
   * Direct requests to Yahoo Finance are blocked by browser security restrictions. Always query Yahoo Finance via the local proxy endpoints inside [src/lib/market.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/market.js):
     * `/yf1/` maps to `query1.finance.yahoo.com`
     * `/yf2/` maps to `query2.finance.yahoo.com`

2. **Robust CSV Importing**
   * CSV parser modifications in [src/lib/csv.js](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/lib/csv.js) must preserve parsing logic across all supported brokers. Use `splitCSV()` for commas embedded in quotes and `parseGerman()` when parsing comma decimal numbers.

---

## 🛠️ Verification & Quality Assurance Checklist

Before declaring any coding task finished:
1. **Verify Compilation**:
   ```bash
   npm run build
   ```
   Ensure the production build compiles cleanly without errors or warnings.
2. **Run Playwright Verification**:
   ```bash
   BASE_URL=http://localhost:5173 npx playwright test
   ```
   All test cases must pass. Add a new test case if you introduce user-facing interaction flows.
3. **Markdown Link Formatting**:
   * Always link modified/referenced files in your responses to the user using the `file://` scheme (e.g., [App.jsx](file:///Users/lucabrandt/Documents/Projekte/aktiv/Celex/celex-release/src/App.jsx)). Do not surround links with backticks.
