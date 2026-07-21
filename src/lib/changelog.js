// Release history shown in the Changelog modal. Newest entry first.
// Add a new entry here each time the "vN" version bump is committed.
export const CHANGELOG = [
  {
    version: 'v20',
    date: '2026-07-21',
    changes: {
      de: [
        'Optionales Konto für geräteübergreifende Synchronisierung deines Portfolios. Lokale Nutzung ohne Konto funktioniert weiterhin unverändert.',
      ],
      en: [
        'Optional account for syncing your portfolio across devices. Local-only usage without an account keeps working exactly as before.',
      ],
      zh: [
        '可选账户，用于跨设备同步投资组合。无账户的本地使用方式保持不变。',
      ],
    },
  },
  {
    version: 'v19',
    date: '2026-06-23',
    changes: {
      de: [
        '15+ neue internationale Broker unterstützt, inkl. CSV-Parsing und Anleitung',
        'Undurchsichtiger Overlay-Hintergrund während der CSV-Verarbeitung behoben',
        'SEO: englischsprachiger Titel & Beschreibung für zweisprachiges Ranking',
      ],
      en: [
        'Added support for 15+ new international brokers, including CSV parsing and a setup guide',
        'Fixed transparent overlay background during CSV processing',
        'SEO: English-first title & description for bilingual ranking',
      ],
      zh: [
        '新增对 15 个以上国际券商的支持，包括 CSV 解析和使用指南',
        '修复了 CSV 处理过程中覆盖层背景透明的问题',
        'SEO：优化英文标题和描述以提升双语排名',
      ],
    },
  },
  {
    version: 'v18',
    date: '2026-06-21',
    changes: {
      de: [
        'Sektordaten werden jetzt auch ohne gecachte Symbole zuverlässig angezeigt',
        'Datumsbeschriftungen im Chart neu positioniert, Skalierungsfehler behoben',
        'Verlaufsdaten auf den vollständig abgedeckten Zeitraum begrenzt, kein Sprung mehr am Anfang',
      ],
      en: [
        'Sector data now always displays reliably, even without cached symbols',
        'Repositioned chart date labels, fixing an SVG scaling distortion',
        'Clipped performance history to the fully-covered period, removing the ramp-up artifact at the start',
      ],
      zh: [
        '即使没有缓存的代码，板块数据现在也能可靠显示',
        '重新定位图表日期标签，修复了 SVG 缩放失真问题',
        '将历史数据裁剪至完整覆盖的时间段，消除了起始处的渐变伪影',
      ],
    },
  },
  {
    version: 'v15',
    date: '2026-06-21',
    changes: {
      de: [
        'Performance-Chart überarbeitet: CSS-Klassen statt Inline-Styles, Nulllinie im Vergleichsmodus',
      ],
      en: [
        'Redesigned performance chart: CSS classes instead of inline styles, zero-baseline in compare mode',
      ],
      zh: [
        '重新设计了业绩图表：使用 CSS 类替代内联样式，比较模式下增加零基线',
      ],
    },
  },
];
