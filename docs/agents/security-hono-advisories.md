# Hono advisories in `npm audit` (found and fixed 2026-11-14)

Status: **fixed** by a lockfile-only update, `hono` 4.13.13 → 4.13.18. `npm audit --audit-level=moderate`
reports 0 vulnerabilities. `package.json` is unchanged.

## Finding
`hono` (was 4.13.13, vulnerable `<=4.13.15`, patched from 4.13.16). Five moderate advisories:

| Advisory | Affected Hono feature |
|---|---|
| GHSA-4m76-xfj5-7975 | `app.mount()` can bypass middleware scoped inside the mount prefix |
| GHSA-h7mg-cq63-vhpq | `RegExpRouter` skips wildcard middleware for some route sets |
| GHSA-3gg2-335m-rxc6 | `css` helper does not escape a split closing tag (HTML injection) |
| GHSA-46wx-v44x-9hh2 | `csrf()` ignores hyperlink-auditing (`text/ping`) requests |
| GHSA-4h7h-rv7c-7m2v | `validator('form')` skips validation for some `multipart/form-data` requests |

## Dependency chain (`npm explain hono`)
```
celex-capital
└─ @google/stitch-sdk@0.3.5                (runtime dependency, used only by server/index.js)
   └─ @modelcontextprotocol/sdk@1.32.1     (hono ^4.11.4, @hono/node-server ^1.19.9 || ^2.0.5)
      ├─ @hono/node-server@2.1.6           (peer: hono ^4 || ^5.0.0-0)
      └─ hono@4.13.18
```
Hono is purely transitive. Nothing under `src/`, `server/`, `scripts/` or `deploy/` imports it and it is
not part of the Vite bundle. The feedback server uses Express. It does ship in the production image
(`Dockerfile`: `npm ci --omit=dev`), so the audit finding was real; the advisories concern features of an
application built with Hono, which this repository does not build, and the only path to it is the Stitch
client behind the internal route `POST /api/stitch/generate` (not routed by nginx).

## Fix
- `npm view hono dist-tags`: latest is 4.13.18 (5.0.0-rc.x is a prerelease and out of range).
- 4.13.18 satisfies the MCP SDK range `^4.11.4` and the `@hono/node-server` peer `^4`.
- `npm update hono` changed only `package-lock.json`. No `overrides`, no other package touched.
- `@google/stitch-sdk` has no version newer than 0.3.5, so a bump through it was not an option.

## Verification
- Resolved tree before/after (`npm ls --all --package-lock-only`): 548 entries, the only difference is
  `hono@4.13.13` → `hono@4.13.18`. `@hono/node-server`, `@modelcontextprotocol/sdk`, `@google/stitch-sdk`
  keep their versions.
- `git diff --numstat` shows `package-lock.json` as 4 insertions, 28 deletions. More than a version bump
  alone needs. The line diff itself could not be read in the session that made the change (reading the
  lockfile was denied by a permission rule), so the extra deleted lines are **not reviewed line by line**;
  the tree comparison above shows they do not change any resolved package. Review the PR diff on GitHub.
- `npm audit --audit-level=moderate`: 0 vulnerabilities.
- `npm ci --omit=dev --dry-run` (the Dockerfile install step): succeeds.
- `import('@google/stitch-sdk')` and `import('hono')` load under Node.
- `server/index.js` started with a dummy `STITCH_API_KEY`: `POST /api/stitch/generate` with `{}` returns
  400 `prompt is required`; with a prompt it loads the SDK and fails at the network call with 500
  (expected without a real key or access to the Stitch service). No import error.
- `npm run lint`, `node scripts/validate-palette.mjs`, `npm run build`: pass.
- Full Playwright suite: 255 passed.
- Not run locally: the Docker image build and container smoke test (no Docker daemon in the session);
  they run in the `container` job of `.github/workflows/ci.yml`.
