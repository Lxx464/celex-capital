# Hono advisories in `npm audit` (documented 2026-11-14)

Status: **open, no dependency changed.** `npm audit` reports 1 moderate finding; CLAUDE.md asks for 0.

## Finding
`hono` (installed 4.13.13, vulnerable `<=4.13.15`, latest 4.13.18). Five advisories, all moderate:

| Advisory | Affected Hono feature |
|---|---|
| GHSA-4m76-xfj5-7975 | `app.mount()` can bypass middleware scoped inside the mount prefix |
| GHSA-h7mg-cq63-vhpq | `RegExpRouter` skips wildcard middleware for some route sets |
| GHSA-3gg2-335m-rxc6 | `css` helper does not escape a split closing tag (HTML injection) |
| GHSA-46wx-v44x-9hh2 | `csrf()` ignores hyperlink-auditing (`text/ping`) requests |
| GHSA-4h7h-rv7c-7m2v | `validator('form')` skips validation for some `multipart/form-data` requests |

## Dependency chain (from `npm explain hono`)
```
celex-capital
└─ @google/stitch-sdk@0.3.5                (runtime dependency, used only by server/index.js)
   └─ @modelcontextprotocol/sdk@1.32.1     (needs hono ^4.11.4, @hono/node-server ^1.19.9 || ^2.0.5)
      ├─ @hono/node-server@2.1.6           (peer: hono ^4 || ^5.0.0-0)
      └─ hono@4.13.13
```
Hono is purely transitive. No file under `src/`, `server/`, `scripts/` or `deploy/` imports it,
and it is not part of the Vite bundle. The feedback server uses Express.

## Exposure assessment
- All five advisories concern features of an application *built with* Hono (mount, router, css helper,
  csrf, form validator). This repository builds no Hono app.
- The only path to Hono is `@google/stitch-sdk` → MCP SDK. The SDK is called as a client from
  `POST /api/stitch/generate`, which nginx does not route (`server/index.js`, "Internal tool").
- It is still installed in the production image (`Dockerfile`: `npm ci --omit=dev`), so the audit
  finding is real even if practical exploitability looks low.
- **Not verified:** whether the SDK's client code path loads Hono at runtime. Reading
  `node_modules` was not possible in the session that wrote this note.

## Options (none applied)
1. **Lockfile-only bump** – `npm update hono`. 4.13.18 satisfies the MCP SDK range `^4.11.4`, so no
   `package.json` change. Same approach as commit 5405e4b. Smallest change; needs review of the
   lockfile diff, `npm audit`, build and a smoke test of `/api/stitch/generate`.
2. **`overrides`** – pin `hono` in `package.json` if the lockfile bump gets reverted by a later install.
3. **Upgrade `@google/stitch-sdk`** – no newer version than 0.3.5 on the registry at the time of writing.

## Before changing anything
- Review the lockfile diff of the chosen option.
- `npm audit` shows 0, `npm run build` and the full Playwright suite pass.
- Start `npm run server` and check the Stitch route returns the "not configured" 503 (no key) rather
  than crashing on import.
