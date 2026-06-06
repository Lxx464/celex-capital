# Design: Add Simplified Chinese Locale

**Date:** 2026-06-03  
**Status:** Approved

## Summary

Add Simplified Chinese (zh) as a third language option in Celex Tracker, alongside German and English.

## Changes

### `src/lib/translations.js`
- Add a `zh` object with all ~140 keys translated to Simplified Chinese
- Add `lang_zh: '中文'` to existing `de` and `en` blocks

### `src/components/SettingsPanel.jsx`
- Add third button to the language segmented control: `Deutsch | English | 中文`

## Non-changes

- `settings.js` — no change; `lang: 'de'` default stays, `'zh'` is valid as-is
- `LangCtx.js` — no change; passes `settings.lang` transparently
- `mkT` fallback chain (`zh → de → key`) handles any missed keys gracefully

## Scope

2 files changed. No new abstractions, no schema changes, no new components.
