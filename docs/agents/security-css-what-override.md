# css-what advisories in `npm audit` (found and fixed 2026-12-11)

Status: **fixed** with an npm `overrides` entry, `css-what` 6.2.2 → 8.1.0. `npm audit` reports 0.

## Finding
Three moderate advisories against `css-what` ≤ 8.0.0: GHSA-4x64-245j-54h4 (raw delimiters re-emitted),
GHSA-2xp8-p559-r942 and GHSA-9j36-46c5-8qff (stack exhaustion on deeply nested selectors).

```
celex-capital
└─ @google/stitch-sdk@0.3.5   (runtime dependency, only server/index.js, route not exposed by nginx)
   └─ cheerio@1.2.0
      └─ cheerio-select@2.1.0  (css-what ^6.1.0, css-select ^5.1.0 → css-what ^6)
```
The risk is low in practice, because the advisories need attacker-controlled selectors. CI fails on any moderate finding, though.

## Why an override
- The latest 6.x (6.2.2) is affected, and only 8.1.0 is patched. `cheerio-select` pins `^6`, so `npm update` cannot fix this.
- `npm audit fix --force` would downgrade `@google/stitch-sdk` to 0.1.0, which is a breaking change.
- `@google/stitch-sdk` latest is 0.3.5; 0.4.0 is only on `next`.

## Verification
- `npm ls css-what`: one copy, 8.1.0 (overridden).
- cheerio 1.2.0 with css-what 8.1.0 resolves attribute, `:not`, `+`, `:has` and `:nth-child` selectors in CJS and ESM.
- `import('@google/stitch-sdk')` still loads.
- The full check suite stays green.

## Remove the override when
`cheerio-select` (or cheerio) accepts a patched `css-what`, or `@google/stitch-sdk` is dropped.
