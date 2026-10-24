# Standalone CSV import guide (v100)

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
