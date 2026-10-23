# Portfolio care implementation plan

**Goal:** Implement the four accepted ideas from “Ideen zur Alltagspflege nach v96”.
**Architecture:** Extend the existing import review, session undo and full-backup flow. Keep all data local; reuse existing controls and Celex DS-v2. No new dependencies.
**Scope:** Replace or explicitly add purchases; show quantity and value differences; remember corrected ISIN/ticker per account and import format; undo position edits/deletions; guide export, file validation and restore.

## Tasks

- [x] Add regression tests for additive holdings, before/after values, correction reuse and format isolation. Implement pure helpers in `src/lib/portfolioImport.js`. Account isolation reuses existing per-account workspace capture/restore, covered by the workflow suite.
- [x] Extend `ImportReview` with mode, comparison and identifier correction fields. Apply saved mappings before preview and save only on confirmation. Protect current holdings against stale import previews.
- [x] Record position changes through existing undo; restore React state and persisted state together, including deletion of the final position. Cover demo isolation and storage failure.
- [x] Extend `FullBackup` with device-transfer steps and a non-destructive validation of the downloaded file. Keep the existing direct export/import controls.
- [x] Add de/en/zh copy and v97 changelog; check browser workflows, lint, build, palette and audit; run full Playwright suite on preview.

## Verification

- Full production-preview suite: 208 tests passed, no retries.
- Lint, production build, palette validation passed; npm audit: 0 vulnerabilities.
- Desktop/mobile import and transfer screenshots inspected. No color/token changes.

## Review focus

- Adding purchases must preserve unrelated holdings and sum quantity and cost, never double-count silently.
- Corrections must survive reload, remain local to their account/format and be included in complete backups; cancel must write nothing.
- Undo of the final position must remain available on the empty screen; account changes clear history.
- Failed storage writes must leave displayed and saved position data consistent.
- Checking a transfer file must never restore or overwrite data; actual restore remains explicit.

## Decisions

- CSV profile identity uses its header format rather than filenames, so successive exports share corrections. PDF statements share a separate profile. Corrections are stored in the existing per-account workspace namespace.
- Complete backup verification compares the selected file with the exported snapshot; ordinary restore continues to accept any valid full backup.
