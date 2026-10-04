# Workspace refinement (v67)

## Local search

The command palette (Ctrl/Cmd+K or the context-bar button) searches positions,
localized settings, history subviews and transaction ID/date/type/ISIN. Opening
a transaction stores its ID as the transaction filter and selects that history
view. Results are capped; dates and IDs distinguish entries. Arrow keys/Enter
select results; the active title is announced in a polite live region.

Market lookup is opt-in and disabled in the demo. It uses only existing same-origin
Yahoo proxies; its cancellation generation prevents old responses replacing a
new query. This does not disable other explicitly enabled portfolio quote calls.

## Undo

Session-only history supports transactions, opening cash, allocation targets,
constituents, savings plans/goals, custom benchmark weights, broker profiles and
explicit personal journal edits. Automatic journal valuations and ordinary UI
preferences do not enter history. Portfolio imports retain their existing dedicated
restore action. Account deletion/full backup replacement are not undo operations.

Keep at most 20 changes and approximately 2 MB (one larger change may be retained).
History is not persisted, exported or shared across accounts; account switches,
demo switches and deleting all data clear it. Undo checks the current stored value
against the recorded after-value and refuses conflicts. Storage failure retains
the history entry and reports an error. It restores only the affected field; it
does not automatically resynchronize cash flows already explicitly copied to
the journal. Synchronization itself is a separate undoable journal edit.

## Savings goals

`savings.goals` is isolated by account/demo and included in validated full backups.
At most 50 goals contain ID, name, EUR target, manually entered saved amount and
valid calendar target date. Progress is capped at 100%. The remaining amount is
divided across contributions today and monthly on the same day (clamped at month
end) through the deadline. An overdue unfinished goal has no feasible monthly
rate. No return, inflation, fees or implicit connection to portfolio value/plans
is assumed. Values and progress carry `data-private`.

## Accessibility and performance

A first-tab skip link focuses the main landmark. The existing focus, contrast
tokens and Radix keyboard tabs are retained; reduced-motion CSS disables CSS
animations/transitions. This is targeted improvement, not WCAG certification.

History, allocation, dividends, simulation and news are separate lazy chunks.
History subviews first mount on demand and then preserve drafts. Position lists
and transaction tables render 100 rows per page; filtering/sorting operate on
the entire dataset and CSV exports are not truncated. Position keyboard cursors
are local to each page. Tests include 2,000 positions, 5,000 transactions and 4x
Chromium CPU throttling; this is a repeatable stress check, not a hardware benchmark.
