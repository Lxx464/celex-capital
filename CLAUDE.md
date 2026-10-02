# Celex Terminal

## Design
Every UI change, new screen, component, prototype or asset follows **Celex DS-v2**
in `.claude/skills/celex-design/SKILL.md` (mirrored at `SKILL.md`). Load that
skill before any visual work. Token values: `src/styles/02-tokens.css`.
Run `node scripts/validate-palette.mjs` after colour changes.

## Project rules & layout
Architecture, folder layout, CSV formats, changelog and backend rules:
`.agents/AGENTS.md`. Data/API and testing notes: `docs/agents/`.

## Commands (verify before every push)
```bash
npm run lint                                    # undefined vars, hook order
npm run build                                   # must pass
npx vite preview --port 4173 &                  # serve the build
BASE_URL=http://localhost:4173 npx playwright test --retries=0
#   cloud session: prefix PW_CHROMIUM=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux/chrome | head -1)
#   known failures on main: footer.spec.js:10, gui_fixes.spec.js:50
node scripts/validate-palette.mjs               # after colour changes
npm audit                                       # keep at 0
```

## Release workflow (standing instructions from the owner)
- Every user-facing change bumps `APP_VERSION` and adds a `CHANGELOG` entry
  (de/en/zh) in `src/data/changelog.js` — shown bottom right (status bar,
  footer). Do this before committing, not afterwards.
- Pull requests are merged automatically (squash not required) once build
  and tests are green. No need to ask; no status reports in between.
