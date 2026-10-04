# Usability refinement (v68)

Scope: make existing functionality easier to understand, without altering
portfolio arithmetic or adding more financial features.

- Each data screen has one main heading, a short purpose statement and optional
  explanations. History guidance follows the selected subview. Missing values
  are explicitly described as unavailable, not zero.
- The visible search action works on desktop and mobile; shortcuts remain.
- KPI and overview value labels say securities value, not net worth, because
  cash is accounted for separately. Gain/loss is explained as purchase-cost
  comparison, not a complete dividend/fee-adjusted return.
- Repeated account background information lives in its existing management
  disclosure. Undo appears only when a change is available. Demo screens do not
  display personal accounts or their totals alongside sample values.
- Settings distinguish holdings-only CSV export from complete JSON backup and
  offer a direct backup link. Deletion requires a warning and explicit confirm;
  cancel and closing the drawer do not delete data.
- The scroll container is a positioned containing block. Hidden absolute file
  inputs no longer enlarge the outer document beyond the viewport, while the
  intended inner scroll area still reaches the footer.

Coverage: footer bounds and file chooser at 1280/390px; all seven data screens
at 390px in German, English and Chinese; delete/cancel and backup navigation.
This is a targeted UX pass, not a claim of exhaustive usability testing with
real users. Further changes should be guided by observed tasks and user feedback.

# v69: Tasks and data clarity

Advanced manual journal entry, risk analysis and rebalancing use native disclosures. Closing a disclosure preserves its mounted inputs. Missing-history, cash-flow, allocation and data-quality notices expose relevant actions; no automatic correction or trading occurs.

Each data view shows quote-source counts and a disclosure with import date and the last complete successful fetch. Fresh quotes expire after three minutes; failed fetches remain distinct from imports. Demo values are explicitly marked as samples. Historical charts, news and dividends have separate sources.

Date and numeric inputs share accessible guidance and native validation messages in German, English and Chinese. Calendar controls retain ISO storage and the existing UTC financial-day conventions; monetary inputs remain EUR regardless of display currency.

`tests/task-flows.spec.js` exercises portfolio import, transaction search, goal creation and restoration of the actual downloaded backup, plus validation, source expiry and preservation of collapsed drafts. These are automated task scenarios, not research with human participants.

# v70: Main actions and mobile tasks

Every data view exposes a primary action in its introduction. History actions follow the selected subview; disclosures open before inputs receive focus. News actions refresh the news source rather than portfolio quotes. Settings expose language, currency/density and backup directly, while additional display and maintenance options are collapsed.

Empty transactions, goals and unknown cash balances explain missing data. Empty searches can reset filters without removing saved records. Mobile content and drawer controls have larger touch targets; transaction tables have a named, focusable scroll region and a visible sideways-scroll hint.

Human testing is prepared in `docs/usability/study.md`, with synthetic CSV fixtures and a blank results sheet. No participants have been contacted or tested. Actual sessions and observations must be supplied before reporting human usability results.
