// Search titles and descriptions for routes outside the seven app screens.
const rows = [
  ['seo_title_imprint', 'Impressum | Celex', 'Legal Notice | Celex', '法律声明 | Celex'],
  ['seo_desc_imprint', 'Impressum von Celex Strategy: Anbieterkennzeichnung nach § 5 DDG und inhaltlich Verantwortlicher nach § 18 Abs. 2 MStV.', 'Legal notice of Celex Strategy: provider identification under § 5 DDG and the person responsible for content under § 18 (2) MStV.', 'Celex Strategy 法律声明：依据 DDG 第 5 条的服务提供者信息及 MStV 第 18 条第 2 款的内容负责人。'],
  ['seo_title_privacy', 'Datenschutzerklärung | Celex', 'Privacy Policy | Celex', '隐私政策 | Celex'],
  ['seo_desc_privacy', 'Wie Celex Daten verarbeitet: Depotdaten im Browser, Kursabfragen über unseren Server bei Yahoo Finance, Auslieferung über Cloudflare.', 'How Celex processes data: portfolio data in your browser, price lookups via our server at Yahoo Finance, delivery through Cloudflare.', 'Celex 如何处理数据：投资数据保存在浏览器中，行情经我们的服务器向 Yahoo Finance 查询，网站通过 Cloudflare 交付。'],
  ['seo_title_terms', 'Nutzungsbedingungen | Celex', 'Terms of Service | Celex', '服务条款 | Celex'],
  ['seo_desc_terms', 'Nutzungsbedingungen des Celex Portfolio Trackers, einschließlich des Hinweises, dass keine Anlageberatung erfolgt.', 'Terms of service for the Celex portfolio tracker, including the notice that it does not provide investment advice.', 'Celex 投资组合追踪工具的服务条款，包括不构成投资建议的说明。'],
  ['analytics_label', 'Nutzungsstatistik', 'Usage statistics', '使用统计'],
  ['analytics_hint', 'Cookielose Seiten- und Nutzungsstatistik mit Umami, ohne Depotdaten. Abschalten gilt für diesen Browser.', 'Cookieless page and usage statistics with Umami, without portfolio data. Switching off applies to this browser.', '使用 Umami 的无 Cookie 页面及使用统计，不含投资数据。关闭仅对本浏览器生效。'],
  ['nav_preview_hint', 'Mit Beispieldaten ansehen', 'View with sample data', '使用示例数据查看'],
  ['demo_start_own', 'Eigenes Depot importieren', 'Import your own portfolio', '导入自己的组合'],
  ['demo_back_own', 'Zu meinem Depot', 'Back to my portfolio', '返回我的组合'],
  ['landing_restore', 'Schon eine Sicherung? Depot wiederherstellen', 'Already have a backup? Restore your portfolio', '已有备份？恢复组合'],
  ['tour_open', 'Mit Beispieldaten ansehen', 'View with sample data', '使用示例数据查看'],
  ['tour_positions_title', 'Jede Position mit Gewinn und Verlust', 'Every holding with its gain or loss', '每个持仓的盈亏一目了然'],
  ['tour_positions_desc', 'Kaufkurs, aktueller Wert und Rendite – aus allen Depots in einer Liste.', 'Buy price, current value and return – from every portfolio in one list.', '买入价、当前价值与收益——所有账户汇于一张列表。'],
  ['tour_dividends_title', 'Wann welche Dividende kommt', 'When each dividend arrives', '股息何时到账'],
  ['tour_dividends_desc', 'Erwartete Ausschüttungen pro Monat und im Jahr, aus deinen Stückzahlen.', 'Expected payouts per month and year, from your quantities.', '按月及按年的预期派息，基于你的持仓数量。'],
  ['tour_dividends_year', 'Pro Jahr erwartet', 'Expected per year', '年度预期'],
  ['tour_allocation_title', 'Wo dein Geld konzentriert ist', 'Where your money is concentrated', '你的资金集中在哪里'],
  ['tour_allocation_desc', 'Gewichte je Position, Region und Branche – Klumpenrisiken auf einen Blick.', 'Weights by holding, region and sector – concentration at a glance.', '按持仓、地区和行业的权重——集中风险一目了然。'],
];
export const SEO_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
