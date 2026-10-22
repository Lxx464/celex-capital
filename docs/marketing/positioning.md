# Celex Terminal — Positioning

Working document, 2026-10-22. Based on the "research, audience, then spend"
framework: no paid promotion until all three sections below are settled and
the core message has been tested for free (organic posts, Reddit, friends).

> Ads amplify a plan. They don't replace one.

## 1. Research — market and alternatives

What people use today to see their portfolio across brokers:

| Alternative | Model | Strength | Gap Celex fills |
|---|---|---|---|
| Broker apps (Trade Republic, Scalable, …) | Free, one broker each | Zero setup | No combined view across brokers |
| Cloud trackers (Parqet, getquin, Finanzfluss Copilot) | Account + cloud sync, freemium | Automatic sync, community | Requires an account; holdings live on someone else's server |
| Portfolio Performance | Free desktop app, local | Very complete, local data | Steep learning curve, desktop only, dated UI |
| Excel / Google Sheets | DIY | Full control | Manual upkeep, no live prices, no dividends view |

Positioning gap: **local and private like Portfolio Performance, but as quick
and good-looking as a cloud app** — in the browser, no install, no account.

Open research tasks before spending:
- Read 20 threads in r/Finanzen, r/eupersonalfinance and the Finanzfluss
  forum about "Depot-Tracker" — note the exact words people use.
- Note the top 3 complaints about cloud trackers (privacy, paywall, sync bugs).
- Check which broker CSV exports people struggle with most.

## 2. Audience — who buys first

Primary: **German-speaking DIY investors, 20–40, with two or more brokers**
(e.g. Trade Republic for the savings plan, Scalable or zero for single stocks).

- Age, location, interests: 20–40, DACH, ETF savings plans, dividends,
  Finanzfluss / Finanztip audience, tech-affine.
- Problem that keeps them up: "I don't know what my whole portfolio is worth
  or how it is spread, because it's split across apps." Second: "I don't want
  to hand my holdings to yet another startup."
- Words they use: *Depot*, *Sparplan*, *Gesamtvermögen*, *alle Depots auf
  einen Blick*, *ohne Anmeldung*, *Datenschutz*, *CSV-Export*.

Secondary: privacy-minded investors outside DACH (IBKR, Robinhood, Fidelity,
Schwab exports are supported), served by the English UI.

Not the audience: active day traders (Celex shows no order books or
intraday charts) and people who want automatic bank sync.

## 3. Message — one sentence, tested before spending

Core promise:

- DE: **Alle Depots. Ein Bildschirm.** Ohne Konto, dein Import bleibt im Browser.
- EN: **Every account. One screen.** No sign-up, your import stays in the browser.

Proof points, in order of importance:
1. CSV import from 20+ brokers (zero, Scalable, Trade Republic, Smartbroker+,
   Flatex, DKB, ING, IBKR, …).
2. No account, free, holdings processed only in the browser.
3. Live prices, dividends calendar, allocation by sector and region,
   rebalancing preview, savings-plan simulation.

Claims to avoid: "bank-grade security", "AI", return forecasts, "nothing ever
leaves the browser" (ticker symbols are sent to the price proxy — say
"your import stays in the browser" instead).

### Free test plan (before any paid ad)

1. Post the carousel in `docs/marketing/carousel/` on TikTok / Instagram and
   a text version on r/Finanzen ("I built…" posts are allowed on Saturdays).
2. Measure: saves and shares per view, demo opens, CSV imports (count only
   locally, no tracking — ask in comments instead).
3. Rewrite the hook once if saves < 1 % of views. Only then consider a small
   paid boost (€5–10/day) on the best-performing organic post.

## Copy rule — make it scannable

People don't read pages or ads, they scan them (F pattern for text, Z pattern
for hero and slides). For every marketing surface:
- Lead each line with the key word (*Gesamtwert*, *Dividenden*, *ohne Konto*).
- One idea per line; hero sub-line at most two lines on desktop.
- Never repeat what the next element already says (the broker strip lists
  brokers, so the hero does not).
- Prefer label/value rows and chips over paragraphs.

## Copy rule — the investor is the hero

Celex is the bridge, not the hero. Describe what the investor gets, not what
the product has:
- Not "Echtzeit-Kurse via Yahoo Finance" but "Kurse aktualisieren sich selbst,
  kein Abtippen".
- Not "Bereit für dein persönliches Terminal?" but "In zwei Minuten weißt du,
  was du hast."
- Test every line: is it about Celex, or about the investor winning?

## Copy rule — choose words on purpose, only say what is true

Words shape how people feel about Celex, so they are chosen deliberately.
But Celex is free and has no "offer": sales swaps like "exclusive
opportunity", "special offer" or "our experts confirm" would be fluff or
false, and DS-v2 §10 rules out marketing fluff. The Celex word list:

| Never say | Say instead | Why |
|---|---|---|
| Echtzeit / real-time | jede Minute, aktuell | Default refresh is 60 s |
| verschlüsselt, sicher gespeichert | bleibt auf deinem Gerät | localStorage is not encrypted |
| nichts verlässt den Browser | dein Import bleibt im Browser | Tickers go to the price proxy |
| 30+ Broker | 20+ Broker | Matches the supported formats |
| Kunden, User | du, Anleger | The investor is the hero |
| wir denken, vielleicht | a concrete number or fact | Hedging reads as doubt |
| Jetzt kaufen, Deal | Demo öffnen, CSV laden | Nothing is sold |

## Copy rule — speak to one group, like a mirror

Write for the primary audience only (investors with two or more brokers),
not for "everyone who invests". The investor should recognise their own
situation in the first line:
- Eyebrow: "Für alle mit mehr als einem Depot".
- Mirror question: "Sparplan in der einen App, Aktien in der anderen?"
- Day traders and bank-sync seekers are not addressed — that is fine.

## Assets in this repo

- Start page hero copy: `landing_*` keys in `src/data/translations.js`.
- Carousel: `docs/marketing/carousel/` (HTML source + rendered PNGs,
  1080×1350, Celex DS-v2).
