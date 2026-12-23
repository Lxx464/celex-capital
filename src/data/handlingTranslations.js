// Shorter ways through the app: phone layout, portfolios, drafts, tape. Rows: key, de, en, zh.
const rows = [
  ['kpi_gain_short', 'Seit Kauf', 'Since purchase', '买入以来'],
  ['tape_pause', 'Kursband anhalten', 'Pause the price tape', '暂停行情滚动'],
  ['tape_play', 'Kursband weiterlaufen lassen', 'Resume the price tape', '继续行情滚动'],
  ['account_rename', 'Umbenennen', 'Rename', '重命名'],
  ['account_rename_save', 'Namen speichern', 'Save name', '保存名称'],
  ['account_new_name', 'Neuer Name', 'New name', '新名称'],
  ['account_delete', 'Depot löschen', 'Delete portfolio', '删除投资组合'],
  ['account_delete_text', '„{name}“ mit {count} Positionen, Buchungen und Verlauf wird aus diesem Browser gelöscht. Das lässt sich nicht rückgängig machen. Unter Verlauf, „Bericht & Sicherung“, kannst du vorher alles speichern.', '“{name}” with {count} positions, its transactions and its history will be deleted from this browser. This cannot be undone. Under History, “Report & backup”, you can save everything first.', '“{name}”及其 {count} 个持仓、交易和历史记录将从此浏览器中删除，且无法撤销。你可以先在“历史”的“报告与备份”中保存全部数据。'],
  ['account_storage_error', 'Das hat nicht geklappt: Der Browserspeicher konnte nicht geschrieben werden. An deinen Depots hat sich nichts geändert.', 'That did not work: the browser storage could not be written. Your portfolios are unchanged.', '操作未成功：无法写入浏览器存储。你的投资组合没有变化。'],
  ['history_estimated_short', 'Geschätzt aus früheren Kursen, keine tatsächliche Depotrendite. Mehr dazu unter „Verlauf“.', 'Estimated from past prices, not your actual return. More under “History”.', '根据历史价格估算，并非真实投资组合收益。详见“历史”。'],
  ['manual_restored', 'Deine angefangene Eingabe ist noch da.', 'What you had started entering is still here.', '你之前未完成的输入仍然保留。'],
  ['manual_discard', 'Eingabe verwerfen', 'Discard entries', '放弃输入'],
];
export const HANDLING_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
