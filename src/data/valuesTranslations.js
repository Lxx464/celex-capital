// Where figures come from: estimated history, portfolio yield, journal without a cash account. Rows: key, de, en, zh.
const rows = [
  ['account_current', 'Aktuelle Kurse', 'Current prices', '当前价格'],
  ['history_return', 'Kursentwicklung', 'Price performance', '价格表现'],
  ['history_auto_note', 'Sobald genug eigene Depotstände gespeichert sind, zeigt das Diagramm diese.', 'Once enough of your own portfolio values are recorded, the chart shows those.', '当记录到足够的组合数值后，图表将显示这些数值。'],
  ['sim_yield_loading', 'Die Dividendenrendite deines Depots wird ermittelt.', 'Working out the dividend yield of your portfolio.', '正在计算你投资组合的股息率。'],
  ['sim_yield_portfolio', 'Aus deinem Depot: Ausschüttungen der letzten 12 Monate.', 'From your portfolio: distributions of the last 12 months.', '取自你的投资组合：过去 12 个月的派息。'],
  ['sim_yield_none', 'Für dein Depot sind keine Ausschüttungen bekannt. Trage einen Wert ein, wenn du welche erwartest.', 'No distributions are known for your portfolio. Enter a value if you expect some.', '未找到你投资组合的派息记录。如有预期，请自行输入数值。'],
  ['sim_yield_use', 'Wert aus deinem Depot nehmen ({value})', 'Use the value from your portfolio ({value})', '使用投资组合的数值（{value}）'],
  ['journal_net_trades', 'Netto-Käufe', 'Net purchases', '净买入'],
  ['journal_positions_note', 'Ohne Geldkonto zählen Käufe als Einzahlung und Verkäufe als Auszahlung. Celex liest sie aus den Stückzahlen deiner Depotstände. Fehlt die passende Buchung, gilt der Kurs des späteren Stands.', 'Without a cash account, purchases count as money paid in and sales as money taken out. Celex reads them from the quantities in your recorded states. Without a matching booking, the price in the later state applies.', '没有现金账户时，买入视为投入，卖出视为取出。Celex 根据已记录状态中的数量识别；若无对应交易记录，则采用较晚状态的价格。'],
];
export const VALUES_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
