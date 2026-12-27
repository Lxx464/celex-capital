# Celex Brand System 1.0

This app implements the **Tracker** variant of the shared Celex brand. It retains its existing dark interface, chart palette, layouts, language support and app data. Ink (#101010), Paper (#F8F7F2), Lime (#E1FF24), the nine-dot signet and Inter come from the approved Celex Brand System v1.0. Lime is an interaction accent, not a financial signal.

Inter regular and bold are WOFF2 Latin subsets of the approved kit's TTFs, served locally with their SIL Open Font License. Since v155 Inter is the only typeface: figures use its tabular numerals, and Martian Mono is gone. CJK text falls back to local system fonts. The favicon, installed app icons, initial paint, link preview and the allocation-share renderer use the same visual identity, without changing the product's naming or routes.

## Look and feel (v155)

The interface follows Apple's Human Interface Guidelines while keeping the Celex signet and colours.

- **Two layers.** Content sits on opaque, borderless cards (`--r-card`, 20px) on the dark canvas. Only what floats above it is glass: the top bar once the page scrolls, and the phone tab bar. Never blur content, and keep the blur at 12px or less; larger values make scrolling stutter.
- **One lime button per view.** A selected tab, segment or filter is a neutral raised surface (`--thumb`), not lime.
- **Sentence case.** No all-caps labels, no wide tracking, no decorative dots, rulers or section numbers.
- **Corners.** Cards and sheets use `corner-shape: squircle` where the browser supports it, with a 1.6 times larger radius so they look equally round. Buttons, fields and pills stay round. Nested shapes: outer radius = inner radius plus the gap.
- **System settings win.** Reduced transparency and increased contrast replace glass with solid surfaces; increased contrast also brings back card outlines.

The rules live in `src/styles/02-tokens.css` (tokens) and `src/styles/11-apple.css` (the last cascade layer).
