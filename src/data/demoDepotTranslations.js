// Sample portfolios of the demo (data/demoDepots.js): switch, search title and
// description. Rows are [key, de, en, zh].
const rows = [
  ['demo_depots', 'Beispieldepot', 'Sample portfolio', '示例组合'],
  ['demo_depot_mix', 'Gemischt', 'Mixed', '混合'],
  ['demo_depot_etf-depot', 'ETF', 'ETFs', 'ETF'],
  ['demo_depot_dividendendepot', 'Dividenden', 'Dividends', '股息'],
  ['demo_depot_tech-depot', 'Tech', 'Tech', '科技'],
  ['demo_depot_title_etf-depot', 'ETF-Depot Beispiel: Demo ohne Anmeldung | Celex', 'ETF Portfolio Example: Live Demo | Celex', 'ETF 组合示例：在线演示 | Celex'],
  ['demo_depot_desc_etf-depot', 'Beispiel für ein ETF-Depot mit vier Fonds: Aufteilung nach Regionen, Verlauf und Simulation direkt ansehen, ohne Anmeldung.', 'Example ETF portfolio with four funds: explore regions, history and a savings simulation right away, without an account.', '由四只基金组成的 ETF 组合示例：无需注册即可查看地区分布、走势和定投模拟。'],
  ['demo_depot_title_dividendendepot', 'Dividendendepot Beispiel: Demo ansehen | Celex', 'Dividend Portfolio Example: Live Demo | Celex', '股息组合示例：在线演示 | Celex'],
  ['demo_depot_desc_dividendendepot', 'Beispiel für ein Dividendendepot mit acht Werten: Ausschüttungen je Monat, Rendite und Branchen direkt ansehen, ohne Anmeldung.', 'Example dividend portfolio with eight holdings: explore payouts per month, yield and sectors right away, without an account.', '由八个持仓组成的股息组合示例：无需注册即可查看每月派息、收益率和行业分布。'],
  ['demo_depot_title_tech-depot', 'Tech-Depot Beispiel: Demo ansehen | Celex', 'Tech Stock Portfolio Example: Demo | Celex', '科技股组合示例：在线演示 | Celex'],
  ['demo_depot_desc_tech-depot', 'Beispiel für ein Tech-Depot mit sechs Werten: Gewinne, Verluste und das Gewicht der größten Position direkt ansehen, ohne Anmeldung.', 'Example tech portfolio with six holdings: explore gains, losses and the weight of the largest position, without an account.', '由六个持仓组成的科技组合示例：无需注册即可查看盈亏和最大持仓的占比。'],
  ['footer_calculators', 'Finanzrechner', 'Calculators', '金融计算器（英文）'],
  ['footer_sample_depots', 'Beispieldepots', 'Sample portfolios', '示例组合（英文）'],
];
export const DEMO_DEPOT_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
