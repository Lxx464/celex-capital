# Release v99 – what ships together and what is still open

Status: local only (not pushed, not deployed). Publishing needs the owner's approval.

## Must ship in one deployment
The privacy policy describes server behaviour, so text and server config go out together.

| Change | Files | Why it is coupled |
|---|---|---|
| Yahoo proxy strips client IP headers and cookies, hides Yahoo `Set-Cookie` | `deploy/nginx.conf` | Privacy § 4 states "without your IP address and without cookies". Text without this config would be wrong. |
| Privacy §§ 2–4, 6, 7, FAQ, footer badge, landing copy | `src/data/translations.js` | Describe the data flow above and the access log (§ 3). |
| Meta, JSON-LD, noscript, fallback copy | `index.html`, `public/llms.txt` | Same claims as the app copy; must not contradict it. |
| Patched runtime dependencies | `package-lock.json` | The Docker image runs `npm ci --omit=dev`; the feedback server only gets the fixes on a rebuild. |

One Docker image built from this commit contains all four. Deploying only the frontend (`dist/`) is not enough.

## Open – owner must confirm before publishing
- **Log retention.** nginx writes the default access log (IP, time, full URL incl. `q=` search term, status, size, referrer, user agent) to the container's stdout. How long Docker/host keeps it is not in the repository. The former "7 bis 14 Tage" was removed because it is unproven; add the confirmed period to § 3 before publishing.
- **Cloudflare.** `real_ip` trusts only private ranges (10/8, 172.16/12, 192.168/16), so the repository does not prove that Cloudflare sits in front. §§ 3 and 6 are worded conditionally ("Ist … vorgeschaltet"). Confirm whether Cloudflare is used, with which settings (security cookies such as `__cf_bm`, Web Analytics, logs) and the data-processing agreement, then make the wording definite.
- **Feedback retention (§ 5).** "nach Erledigung gelöscht" depends on the mailbox; the in-app form opens the user's e-mail program (`mailto:`), `/api/feedback` is not used by the app.
- **Legal review.** Texts were aligned to facts only; no legal or licence assessment was made.
