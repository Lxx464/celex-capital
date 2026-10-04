# Portfolio workflows (v65)

## Complete backups and portfolios

`celex-complete` version 1 JSON captures all personal managed keys, all archived accounts, and global app settings. Quotes, symbol caches, unrelated browser keys and demo data are excluded. File imports are limited to 20 MB, validated before any write, and require an explicit replacement preview. Financial ledger/cash/holding/journal data and settings are validated. Unknown root storage keys cannot be injected. Storage failures attempt to restore the prior personal state and metadata; localStorage is not an atomic database.

The active account uses legacy personal keys to preserve existing imports and integrations. `celex_accounts_v1` stores names, identifiers and **inactive** account bundles. Switching archives the outgoing bundle and restores the incoming bundle, clears quote caches, hydrates the journal and remounts scoped UI. Global settings remain shared. Up to 20 accounts are supported, subject to browser storage quota. No account is deleted by switching; the existing delete-all action removes every personal account and its backups.

The combined overview explicitly uses the active display valuation and inactive raw CSV valuations, plus calculable cash balances. It is not a synchronized combined return series. Missing cash accounts are omitted, not fabricated as known zeroes. Each account keeps separate journal cash flows, ledger, targets, preferences and mapping profiles. Full backup export is also available on the landing screen, enabling recovery in a fresh browser.

## Broker profiles

CSV headers are mapped explicitly to broker reference, date, type, ISIN, quantity, amount, fees and currency. Number/date formats and source transaction types are confirmed. Profiles are saved per header signature and per account. Missing optional quantity/fee defaults to zero, absent currency defaults to EUR. Trades require an ISIN and positive quantity; references, dates and amounts are mandatory. Foreign currency data is rejected. Trade amounts exclude separate fees. Dividend columns can be gross or net; net data is normalized to gross plus deductions before canonical validation. Signed amounts are normalized by selected transaction type. Unsupported records are rejected, not silently discarded. Multiline quoted records and preambles require preprocessing; standard single-line CSV records are supported. Canonical CSV still bypasses mapping, but invalid canonical records cannot fall through to guessed mappings.

## Cash and performance

Cash is an explicitly known EUR **end-of-day** opening balance plus later ledger cash movements. Opening-day movements are already included; buy/withdrawal/fee reduce cash, sell/deposit/dividend increase it, with separate fees deducted. No booked trade changes the raw holdings automatically. Negative cash is flagged and is not treated as a valid automatic valuation.

New automatic snapshots include known cash for their valuation date. Manual snapshots have an explicit cash-inclusive toggle. Old states are not retroactively inflated. A change in cash basis invalidates the return estimate until the period uses consistent states. Synced dividends that remain on the configured cash account use `dividend_retained`; they do not add to closing wealth twice. Changing the cash opening reclassifies previously synced dividends and resets cash-flow confirmation.

Fees sum recorded deductions and standalone fee amounts over selected dates/ISIN. Dividend deductions may include tax. The optional ratio is cost / trading volume, not portfolio expense ratio or TER. Unbooked expenses are not estimated.

The data-quality center flags duplicate identifiers, missing/failed quotes, quantity-times-price mismatches, similar transaction fingerprints, manual/synced cash-flow duplicates, negative cash, unconfirmed flows and trade/snapshot quantity mismatches. Potential duplicates are suggestions for review, never automatic deletion.

Verification: `workflow_math.spec.js`, `workflow_workspace.spec.js`, prior analysis/financial regression suites, lint and production build.
