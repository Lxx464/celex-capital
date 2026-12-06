# Celex Terminal

## Design
Every UI change, new screen, component, prototype or asset follows **Celex DS-v2**
in `.claude/skills/celex-design/SKILL.md`. Load that
skill before any visual work. Token values: `src/styles/02-tokens.css`.
Run `node scripts/validate-palette.mjs` after colour changes.
The design system may be adapted when a change needs it (owner's standing
instruction): update tokens/code and the skill document in the same change.

## Project rules & layout
Architecture, folder layout, CSV formats, changelog and backend rules:
`.agents/AGENTS.md`. Data/API and testing notes: `docs/agents/`.

## Commands (verify before every push)
```bash
npm run lint                                    # undefined vars, hook order
npm run test:unit                               # Sentry event filter (node:test)
npm run test:math                               # calculation/parser specs, no browser (~3 s)
npm run build                                   # must pass
npx vite preview --port 4173 &                  # serve the build
BASE_URL=http://localhost:4173 npx playwright test --retries=0   # both projects
#   cloud session: prefix PW_CHROMIUM=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux/chrome | head -1)
node scripts/validate-palette.mjs               # after colour changes
npm audit                                       # keep at 0
```

## Release workflow (standing instructions from the owner)
- Every user-facing change bumps `APP_VERSION` in `src/data/version.js` and adds a `CHANGELOG` entry
  (de/en/zh) in `src/data/changelog.js` — shown bottom right (status bar,
  footer). Do this before committing, not afterwards.
- Pull requests are merged automatically (squash not required) once build
  and tests are green. No need to ask; no status reports in between.

<!-- token-efficiency -->
## Token-Effizienz
- Knapp antworten, Ergebnis zuerst, keine Recaps; sichtbaren Code/Diffs nicht wiederholen.
- Erst Grep/Glob, dann nur relevante Ausschnitte lesen (offset/limit); keine Datei doppelt lesen.
- Änderungen per Edit statt Datei neu schreiben; unabhängige Tool-Calls parallel.
- Shell-Output begrenzen (`| tail -n 40`, `-q`) – aber Exit-Codes von Tests/Checks nicht durch Pipes verstecken.
- Nicht lesen: node_modules, dist, build, .next, coverage, Lockfiles, *.min.js, *.map, Bilder/Fonts.
- Tests/Builds gezielt statt komplette Suite, solange nicht final verifiziert wird. Subagents nur für breite Suchen.
