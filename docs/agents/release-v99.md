# Release v99/v100 – what ships together and what is still open

v99 is deployed (image from `cdca69e`). v100 changes server logging and the privacy text to match it.

## Must ship in one deployment
The privacy policy describes server behaviour, so text and server config go out together in one Docker image.

| Change | Files | Why it is coupled |
|---|---|---|
| nginx: `access_log off`, `error_log … crit` (v100) | `deploy/nginx.conf` | Privacy § 3/§ 4 state that the web server keeps no access log. |
| Yahoo proxy strips client IP headers and cookies, hides Yahoo `Set-Cookie` (v99) | `deploy/nginx.conf` | Privacy § 4: "without your IP address and without cookies". |
| Privacy §§ 2–7, FAQ, footer badge, landing copy | `src/data/translations.js`, `src/overlays/FeedbackPanel.jsx` | Describe the behaviour above, Cloudflare and the mailto feedback route. |
| Patched runtime dependencies (v99) | `package-lock.json` | The image runs `npm ci --omit=dev`; the feedback server gets them on rebuild. |

`tests/self-serve.spec.js` checks that `nginx.conf` and the policy agree.

## Confirmed by the owner (2026-10-24)
- Cloudflare proxy is active for celexstrategy.com → named as processor in § 3, cookie `__cf_bm` in § 6.
- Access logs switched off instead of stating a retention period.

## Still open – outside the repository
- **Reverse proxy `sunshineelas-proxy` on the NAS** sits in front of the container and may write its own access logs (with IPs and URLs). § 3 says "our web server stores no access logs"; that is only true for the whole chain if that proxy does not log either (or its retention is stated).
- **Cloudflare account settings** (Web Analytics, Bot Fight Mode, log retention, DPA accepted in the dashboard) are not visible from the repository.
- **Feedback deletion (§ 5)** is a promise the mailbox owner has to keep.
- **Yahoo Finance data**: prices come from an unofficial endpoint without a data licence.
- **Imprint**: whether a second fast contact channel, VAT ID or register entry is needed depends on the business setup.
- **Legal review**: texts were aligned to facts only; no legal assessment was made.

## Noticed, not changed
`real_ip` trusts only private ranges. Behind Cloudflare, the right-most untrusted address in `X-Forwarded-For` is the Cloudflare edge, so rate limits likely apply per Cloudflare edge rather than per visitor (unverified; `set_real_ip_from` for Cloudflare's ranges plus `CF-Connecting-IP` would fix it).
