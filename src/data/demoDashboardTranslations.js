// Demo and dashboard wording: why benchmarks are off, mobile position details,
// Rows are [key, de, en, zh].
const rows = [
  ['bench_demo_off', 'Vergleich in der Demo nicht wählbar: Beispieldaten haben keinen echten Kursverlauf, mit dem sich vergleichen ließe.', 'Comparison is not available in the demo: sample data has no real price history to compare against.', '演示中无法对比：示例数据没有可供比较的真实价格走势。'],
  ['bench_recorded_off', 'Vergleich nicht wählbar: Dieser Verlauf besteht aus deinen gespeicherten Depotständen, nicht aus Kursen.', 'Comparison is not available: this history is made of your saved portfolio values, not of prices.', '无法对比：此走势由您保存的组合价值构成，而非价格。'],
  ['pos_details', 'Details', 'Details', '详情'],
  ['pos_details_less', 'Weniger', 'Less', '收起'],
  ['pos_details_label', 'Details zu {name} ein- oder ausklappen', 'Show or hide details for {name}', '展开或收起 {name} 的详情'],
];
export const DEMO_DASHBOARD_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
