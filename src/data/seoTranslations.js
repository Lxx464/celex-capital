// Search titles and descriptions for routes outside the seven app screens.
const rows = [
  ['seo_title_imprint', 'Impressum | Celex', 'Legal Notice | Celex', '法律声明 | Celex'],
  ['seo_desc_imprint', 'Impressum von Celex Strategy: Anbieterkennzeichnung nach § 5 DDG und inhaltlich Verantwortlicher nach § 18 Abs. 2 MStV.', 'Legal notice of Celex Strategy: provider identification under § 5 DDG and the person responsible for content under § 18 (2) MStV.', 'Celex Strategy 法律声明：依据 DDG 第 5 条的服务提供者信息及 MStV 第 18 条第 2 款的内容负责人。'],
  ['seo_title_privacy', 'Datenschutzerklärung | Celex', 'Privacy Policy | Celex', '隐私政策 | Celex'],
  ['seo_desc_privacy', 'Wie Celex Daten verarbeitet: Depotdaten im Browser, Kursabfragen über unseren Server bei Yahoo Finance, Auslieferung über Cloudflare.', 'How Celex processes data: portfolio data in your browser, price lookups via our server at Yahoo Finance, delivery through Cloudflare.', 'Celex 如何处理数据：投资数据保存在浏览器中，行情经我们的服务器向 Yahoo Finance 查询，网站通过 Cloudflare 交付。'],
  ['seo_title_terms', 'Nutzungsbedingungen | Celex', 'Terms of Service | Celex', '服务条款 | Celex'],
  ['seo_desc_terms', 'Nutzungsbedingungen des Celex Portfolio Trackers, einschließlich des Hinweises, dass keine Anlageberatung erfolgt.', 'Terms of service for the Celex portfolio tracker, including the notice that it does not provide investment advice.', 'Celex 投资组合追踪工具的服务条款，包括不构成投资建议的说明。'],
  ['analytics_label', 'Nutzungsstatistik', 'Usage statistics', '使用统计'],
  ['analytics_hint', 'Nur mit deiner Zustimmung: cookielose Seiten- und Nutzungsstatistik mit Umami (EU), ohne Depotdaten. Gilt für diesen Browser.', 'Only with your consent: cookieless page and usage statistics with Umami (EU), without portfolio data. Applies to this browser.', '仅在您同意后启用：使用 Umami（欧盟）的无 Cookie 页面及使用统计，不含投资数据。仅对本浏览器生效。'],
  ['consent_text', 'Darf Celex zählen, welche Seiten genutzt werden? Dafür lädt Umami (EU) ein Skript, das Browser, Bildschirmgröße und Sprache ausliest. Keine Cookies, keine Depotdaten. Jederzeit änderbar in den Einstellungen.', 'May Celex count which pages are used? Umami (EU) then loads a script that reads your browser, screen size and language. No cookies, no portfolio data. You can change this any time in Settings.', 'Celex 可以统计哪些页面被使用吗？为此 Umami（欧盟）会加载一个读取浏览器、屏幕尺寸和语言的脚本。不使用 Cookie，不含投资数据。可随时在设置中更改。'],
  ['consent_details', 'Details', 'Details', '详情'],
  ['consent_decline', 'Ablehnen', 'Decline', '拒绝'],
  ['consent_accept', 'Zulassen', 'Allow', '允许'],
  ['nav_preview_hint', 'Mit Beispieldaten ansehen', 'View with sample data', '使用示例数据查看'],
  ['demo_start_own', 'Eigenes Depot importieren', 'Import your own portfolio', '导入自己的组合'],
  ['demo_back_own', 'Zu meinem Depot', 'Back to my portfolio', '返回我的组合'],
  ['landing_restore', 'Schon eine Sicherung? Depot wiederherstellen', 'Already have a backup? Restore your portfolio', '已有备份？恢复组合'],
  ['tour_open', 'Mit Beispieldaten ansehen', 'View with sample data', '使用示例数据查看'],
  ['tour_dividends_year', 'Pro Jahr erwartet', 'Expected per year', '年度预期'],
];
export const SEO_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
