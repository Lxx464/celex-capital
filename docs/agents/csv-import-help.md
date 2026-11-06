# Standalone CSV import guide (v101)

Approved scope: one German article, two existing approved CSV fixtures, links
from the app, canonical metadata, sitemap entry and existing design. This is a
search-discovery experiment, not evidence of demand, retention or payments.
No new library, tracking, financial feature or broker support.

## Integration

- Source: `hilfe/portfolio-csv-import/index.html`; Vite builds it alongside the SPA.
- Canonical: `https://celexstrategy.com/hilfe/portfolio-csv-import/`.
- The full article is delivered as HTML, works without JavaScript and uses shared
  fonts/tokens. This approved German editorial page is intentionally not a
  multilingual app screen. App link labels are translated in de/en/zh.
- CSVs: `public/hilfe/portfolio-csv-import/`; UTF-8 BOM, semicolon, decimal comma.
  The untouched template is ignored by the parser. The fictitious sample yields
  quantities 10 and 5, value EUR 1,250, cost EUR 1,000.
- Nginx serves canonical HTML directly and redirects slashless/index.html forms.
  Relative redirects preserve external HTTPS/ports behind the reverse proxy.
  `scripts/check-csv-help.sh` checks index-module loops, relative redirects and
  the exact download bytes against a running Nginx instance.
- Service worker v3 excludes this page from the cached SPA shell. It does not
  promise an offline copy of the guide or its downloads.

## Acceptance / verification

`tests/csv-help.spec.js` checks server-delivered HTML, metadata, no-JS reload,
actual downloads and parser values, app link/sitemap, phone width/actions and
preservation of the offline app shell. All four tests failed on the original
v99 tree (missing page/links/downloads), then passed after integration.

Final checks: lint, build, palette, npm audit, full Playwright suite and CI
Nginx routing smoke test (`scripts/check-csv-help.sh URL`). Record actual results in the PR.

## Release boundary

The user's approval covers integration of the approved draft. Deployment to the
NAS requires separate explicit approval. No Search Console submission, Reddit
post, outreach, analytics or marketing automation is included. r/Finanzen stays
excluded. After an approved deployment, verify the live URL and downloads, then
use the existing GSC property to inspect that exact URL. Search clicks are not
active users or proof of a viable business.

## Review

Independent review found that Nginx default absolute redirects would drop the
external port in container CI (and use HTTP behind the HTTPS proxy). Both exact
redirect locations now use `absolute_redirect off`; the dedicated smoke test
checks relative Location headers and follows them. No other actionable findings.
The existing GitHub credential cannot modify workflow files, so the existing
workflow is unchanged; the additional smoke test is run separately.

## Concurrent main update

PR #37 added privacy/server corrections as v100 while this guide was being
prepared. The guide branch includes that main update; the new guide is v101.
The v100 changelog and its logging/privacy changes are preserved.

## Final local validation (2026-10-24)

- Lint and production build pass; shared palette validation passes.
- npm audit: 0 known vulnerabilities in the unchanged dependency tree.
- Full Playwright suite after merging main v100: 229/229, retries=0.
- Nginx 1.28.0 built from nginx.org in /private/tmp only: smoke test fails with
  absolute redirects before the review fix, passes with the final config.
  This local harness changes only the listen port, document root, include and log
  paths. No NAS/production server configuration was changed.
- Desktop and 390px phone checked visually. CSV download bytes are preserved
  (UTF-8 BOM / CRLF) via a narrow .gitattributes rule.


## Focused local revision (2026-11-05, v104)

The live article was inspected and already covered the core import workflow.
This revision adds a concise answer, six anchor-linked steps, practical CSV export
instructions, and troubleshooting for empty imports, delimiter issues and
unit-price/total-value confusion. The final demo link opens sample positions.
Canonical URL, title, CSV bytes, parser, server config and existing analytics
are unchanged. Only this article's sitemap lastmod is advanced.

Local branch: codex/csv-help-clarity, based on origin/main 2fb4cb4.
Lint, build, palette and all five focused help tests pass. Desktop and 390px
phone inspected visually; no horizontal overflow. Full regression result is
recorded in the delivery note. Existing Vite configuration/chunk warnings remain.

Current npm audit reports one moderate advisory, GHSA-rmxm-3fg6-px4f, in
@hono/node-server@2.1.1 via @google/stitch-sdk -> @modelcontextprotocol/sdk.
Dependencies were not changed by this article revision. The SDK is a production
dependency and imported by server/index.js; actual exposure of Hono serveStatic
is not established by npm audit. This is not a clean security release gate.
No automatic dependency fix was applied outside the authorized article scope.
No push, pull request, merge, deployment or indexing request.

Regression result: 241/242 in the full suite; the sole failure identified the
static index.html softwareVersion still at 103. Updated it to 104 and rebuilt;
all 8 SEO tests then passed. The full suite was not repeated after that
single metadata correction. git diff --check passes.


## Security follow-up resolved locally (2026-11-06)

Supersedes the open advisory above: @hono/node-server updated from 2.1.1 to
2.1.6 within the existing transitive range. Exactly one installed package changed;
package.json unchanged. npm audit now reports 0 known vulnerabilities.
The application serves static files with Nginx and its API with Express; no
application call to Hono serveStatic was found. SDK ESM import and local server
validation/size/rate-limit/error paths pass without SMTP or Stitch credentials.
Lint and production build pass; full Playwright run: 242/242, retries=0.
No new local Docker/Nginx run (neither installed), no live deployment test.
The approved v104 help-page changes remain in place. No commit/push/PR/deploy.
