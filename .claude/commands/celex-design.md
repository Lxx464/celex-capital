---
name: celex-design
description: Generate well-branded interfaces and assets for Celex Strategy — prototypes, mocks, or production code. Reads the full design system from ~/celex-design-system/.
user-invocable: true
---

Read `~/celex-design-system/readme.md` first. Then explore the other files as needed.

The full design system lives at `~/celex-design-system/`:

```
~/celex-design-system/
  readme.md                  ← Full design spec — read this first
  SKILL.md                   ← Skill definition (already loaded)
  styles.css                 ← Entry point (imports all tokens)
  tokens/
    fonts.css                ← Geist + Geist Mono (Google Fonts CDN)
    colors.css               ← 136 color tokens (brand, navy, cream, semantic)
    typography.css           ← Type scale + weights
    spacing.css              ← 4px grid + layout rails
    effects.css              ← Radii, blur, shadows, motion, privacy mode
    base.css                 ← Reset + body defaults + utilities
    components.css           ← cx-* component CSS classes
  assets/
    celex-logo-icon-512.png  ← The X mark (squircle PNG, 512×512)
  components/
    buttons/Button.jsx       ← Primary / secondary / ghost buttons
    buttons/IconButton.jsx   ← Icon-only button
    buttons/Button.prompt.md ← Usage rules + prop reference
    forms/Input.jsx          ← Text input
    forms/Switch.jsx         ← Toggle switch
    forms/Segmented.jsx      ← Segmented control
    surfaces/Card.jsx        ← Glass card
    surfaces/Badge.jsx       ← Status badge
    surfaces/Tag.jsx         ← Label tag
    surfaces/Avatar.jsx      ← Asset / broker avatar
    data/StatRow.jsx         ← KPI row (label + value, privacy-aware)
    data/AssetRow.jsx        ← Portfolio row (ticker + metrics)
    data/PrivacyToggle.jsx   ← eye/eye-off toggle
  guidelines/                ← HTML specimen cards (open in browser for visuals)
  ui_kits/terminal/          ← Full interactive terminal app (React + CSS)
```

## When to use what

**Prototypes / mocks / slides:**
- Copy `~/celex-design-system/styles.css` (or inline the relevant token files) into a self-contained HTML file
- Copy `~/celex-design-system/assets/celex-logo-icon-512.png` for the brand mark
- Reference the terminal UI kit in `ui_kits/terminal/` for layout patterns

**Production code (this project):**
- Read the relevant `components/*.prompt.md` files for usage rules before writing JSX
- CSS belongs in `style.css` — use `var(--token)` names from the design system
- All user-visible strings → `src/lib/translations.js` (de + en)
- Icons → lucide-react (already installed)

## Quick token reference

Brand anchors: `--celex-navy #141938` · `--celex-cream #F1EBDD`
Gain: `#34D88E` · Loss: `#FF5C61` · Signal: `#6E8BFF` · Warning: `#FFCB57`
Surfaces: glass stack = `rgba(20,25,56,0.55)` + `backdrop-filter: blur(24px) saturate(150%)` + `1px solid rgba(255,255,255,0.10)`
Motion: `--ease-out-deep: cubic-bezier(0.16,1,0.3,1)` · `--dur: 260ms`

If the user invokes this without a specific task: ask what they want to build (prototype HTML or production React code), then execute.
