# Project: Celex Portfolio Tracker

## Tech Stack
- **Frontend:** React 18 (Vite), HTML5, CSS3
- **Design Style:** Minimalist, highly polished, functional, and modern UI
- **Server & Deployment:** Nginx (`nginx.conf`), Docker (`Dockerfile`)

## Core Project Structure
- `src/main.jsx` - Application entry point
- `src/App.jsx` - Root component, top-level state and layout
- `src/components/` - UI components (PortfolioTab, AnalyseTab, etc.)
- `src/lib/translations.js` - i18n source of truth (German/English)
- `style.css` - Global styles, custom properties, and UI layouts

## Coding Guidelines & Code Style
- **React:** Write clean, modular, functional components and hooks.
- **Surgical Modifications:** Only modify precise functions or blocks needed. Do not rewrite or reformat surrounding code.
- **CSS Architecture:** Keep styles structured in `style.css`. Use CSS variables for consistency.
- **i18n:** All user-visible strings must have both `de` and `en` keys in `src/lib/translations.js`.
- **State Management:** Keep application state predictable; ensure clean data flow.

## Build & Deployment Commands
- **Local Dev:** `npm run dev`
- **Build:** `npm run build`
- **Docker Build:** `docker build -t celex-release:vNN .` (increment NN for each release)
- **Docker Deploy:** Stop old container, remove it, then run:
  ```bash
  docker run -d --name celex-release --network sunshineelaskreativwelt_sunshineelas-network celex-release:vNN
  ```

## Browser Verification & Testing
- **Tooling:** Local Playwright / Headless Chromium setup.
- **Rule:** Refer to `.claude/skills/browser_verification.md` before launching browser automated sessions. Always prioritize the accessibility tree via `read_page`.
