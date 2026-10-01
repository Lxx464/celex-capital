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
npm run build                                   # must pass
npx vite preview --port 4173 &                  # serve the build
BASE_URL=http://localhost:4173 npx playwright test --retries=0
#   cloud session: prefix PW_CHROMIUM=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux/chrome | head -1)
#   known failures on main: footer.spec.js:10, gui_fixes.spec.js:50
node scripts/validate-palette.mjs               # after colour changes
npm audit                                       # keep at 0
```
