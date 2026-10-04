# Local financial workspace (v63)

## Data and privacy

- `celex_journal_v1` is the personal EUR journal. The demo journal is separate, illustrative and session-only; entering the demo never overwrites personal records.
- CSV imports capture the observed portfolio at their import date (`port_synced`). Opening an old CSV again must not create a new valuation date. Legacy CSVs without a usable timestamp establish one initial observation, not a daily fabricated series.
- Successful complete holding-quote refreshes capture a current observed state. FX-only, empty and partial results do not create a complete quote-valued journal state.
- Foreign-currency quotes require valid fresh conversion quotes for EUR valuation. Missing FX must preserve prior prices/CSV values, not create apparently fresh EUR values from a default exchange rate.
- There is one state per UTC date. Auto-records update their date; manually supplied states take precedence. Actual holding names, identities, quantities and values are retained on automatic records.
- A manual state replaces that date only. Cash flows and manual records require explicit saving. JSON export is the journal backup; JSON import merges records, rejects invalid dates/currencies and requires renewed flow confirmation. Sample backups cannot be imported as personal journals.
- Browser storage failure leaves journal edits in memory and displays a backup warning. Clearing the portfolio clears the personal journal too.
- Growth beyond 5,000 states or cash flows is blocked with a backup warning; existing financial history is not silently trimmed to accommodate new records.

## Return accounting

Recorded value history is the default for personal portfolios. An optional price reconstruction is labelled illustrative: it uses today's quantities and current FX rates, not historical transactions. Value change is not labelled investment return.

Between first and last journal states:

```
net flows = deposits - withdrawals
market/residual gain = ending value - starting value - net flows - reinvested dividends
total gain = market/residual gain + paid-out dividends + reinvested dividends
Modified Dietz return = total gain / (starting value + time-weighted net flows)
```

Flows on the opening date are already included in the opening state and excluded from the interval. Remaining flows are weighted at UTC day end. Paid-out dividends are assumed outside the portfolio value; reinvested dividends are assumed included. The residual also contains realized gains/losses and fees. This is an estimate, not a TWR or XIRR. No return is shown without two distinct dates, confirmed complete flows and a positive denominator. New/changed records invalidate confirmation.

## Projections and allocation

The simulator uses EUR contributions at month start, effective annual price growth, an annual portfolio-value fee applied monthly, and a separate monthly distribution assumption. Distributions stay outside wealth unless reinvested. Inflation deflates each year's value to today's purchasing power; contribution and dividend headline totals remain nominal. Conservative/middle/optimistic growth assumptions are middle ±3 percentage points, not confidence intervals. Taxes, transaction costs and stochastic risk are not modelled.

Target allocation uses the existing stock/ETF/crypto classification. A target is inactive until explicitly saved, must sum to 100%, and produces zero-sum adjustments at a fixed portfolio value. It does not create trades or recommend a target.

## Workspace preferences and quote quality

`celex_workspace_v1:personal:*` and `celex_workspace_v1:demo:*` independently store filters, sorts, history source/range/benchmark, simulation assumptions, targets, allocation drilldown, dividend month, news tag and footer expansion. Personal `/` restores the last screen only when a saved portfolio exists; direct URLs win. Journal edits are not preferences.

Holding quotes retain `fetchedAt`, optional provider `marketAt`, and a failed-refresh flag. “Recently fetched” describes retrieval, not an open exchange or streaming price. Old/legacy quotes are cached, failed updates are explicitly marked, and positions without quotes remain CSV snapshots. Monetary values and chart axes use `data-private`.

## Tests

`financial_workspace_math.spec.js` covers cash-flow signs, dividend accounting, Dietz weighting, invalid input, annual projection assumptions, negative growth, inflation/fees and allocation math. `financial_workspace.spec.js` exercises real UI forms, backup handling, isolation, quote badges, persistent preferences, targets, three languages and mobile layout. Run the entire Playwright suite with `--retries=0` against a freshly built preview.
