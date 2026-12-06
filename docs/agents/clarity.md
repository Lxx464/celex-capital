# v71: Fifteen improvements

1. Prioritize figures: recorded journal metrics precede the historical chart; dividends start with expected versus recorded payouts. Other screens retain their existing leading portfolio, allocation, simulation and news figures.
2. Explain terms in keyboard-accessible native disclosures beside estimated return, combined cash/securities assets and the fee ratio.
3. Show search/filter state, full matching count and one reset action for holdings, transactions and news.
4. Remember holdings pages, fee filters and session scroll positions separately by account/demo, route and history subview. Late-loaded content restores its scroll position when it grows.
5. Shared loading/failed/empty messages identify quote, dividend and news sources. A failed fetch is not treated as an empty successful result. Partial news results are not cached as a complete success.
6. Financial workspace writes report their affected data and device persistence. Failed writes remain in account-isolated memory across view changes and are included in complete backup exports; the warning explains that reloading loses these unsaved values. Journal-specific feedback remains alongside its forms.
7. Journal, cash, goal, savings plan and mapping forms register dirty state. Screen navigation and account/demo changes warn before discarding. Browser unload uses the browser's own warning. Edited holdings previews also confirm cancellation. History subviews preserve visited forms rather than discarding them.
8. Canonical transaction CSV and broker conversion failures identify the first invalid row and field with a localized correction. Import remains atomic. Row numbers include the header; broker previews ignore empty lines. Structural/header problems point to the mapping/header instead of guessing a row.
9. Transaction previews count new, changed and unchanged references. Holdings previews explicitly describe replacement of the full holdings list and removals.
10. Fee dates and position filters persist. The fee ratio explains its trade-volume denominator and the inclusion of separate fee entries; missing ledger entries remain missing.
11. Expected dividends (v116: annual amount from the payment rhythm, `lib/dividends.js`, converted to EUR; unknown currencies give no figure; v117: with three or more payments, one above 2.5× the median amount is a special dividend and is left out of rhythm and annual amount) remain separate from recorded cash payouts in the trailing twelve months. Reinvested entries are excluded from recorded payouts; retained cash dividends are included. Neither display certifies bank payment.
12. Full backup records when export was started and explicitly requires the user to check the download file. It does not claim to verify successful file delivery or create automatic backups.
13. Radix focus traps and native keyboard controls are retained; close labels are localized. Shared dialogs explicitly return focus to the connected opener, including dialogs opened without a Radix trigger. Keyboard tests cover disclosure expansion, search focus restoration and the previous navigation, tables and dialog flows.
14. Reflow checks use 320/640 CSS-pixel viewports (zoom-equivalent layout) and enlarged typography tokens in all three languages. These checks do not claim testing every browser's native zoom implementation.
15. Storage-change notifications identify the affected scope/key, so preference writes do not reparse financial ledgers. Translation callbacks, transaction filtering, merging and fee totals are memoized. CPU-throttled checks cover 2,000 holdings / 5,000 transactions with bounded rendered rows and a search latency ceiling.

Human research remains a separate prepared activity in `docs/usability/study.md`; no participant observations are invented.

## Number format and history FX (v117)

- CSV import (`lib/csv.js`): `detectNumberFormat` decides 'de' or 'en' per file from its unambiguous cells ("12,50", "1.234,56", "1,234,567"); only cells that are ambiguous alone ("1.234") follow the file. With no unambiguous cell, `;`/tab files are read as German and `,` files as English, and `ImportReview` shows `care_numfmt_guess` with the first such cell and its reading. IBKR activity statements are always 'en'.
- Estimated history (`lib/historyValue.js`): each close is converted at that day's `EUR<code>=X` rate (minor units such as GBp via the major currency). A holding whose rate cannot be loaded is left out and lowers the coverage figure; it is never counted as euros.
- v118: with recorded transactions (`workspace transactions`), `qtyAt` gives each holding today's quantity minus the buys and plus the sells after a day (UTC day, trade day counts as held, never below zero); ISINs sold out since are fetched too. Without transactions today's quantity is used. `fetchHistory` caches per symbol and range for 10 minutes (in memory, in-flight requests merged, failures not kept).
- v118 quotes: a failed or offline refresh keeps every known price, marks it `stale` (badge "Quote request failed") and the status bar adds "as of <time or date>" of the last complete refresh.

