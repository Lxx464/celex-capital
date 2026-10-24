const rows = [
  ['guide_download_template', 'Vorlage herunterladen', 'Download template', '下载模板'],
  ['guide_status_verified', 'Direktimport: Der Exportweg ist durch öffentliche Quellen belegt. Prüfe die Vorschau vor dem Import.', 'Direct import: the export path is confirmed by public sources. Check the preview before importing.', '直接导入：导出路径已由公开资料确认。导入前请检查预览。'],
  ['guide_status_template', 'Kein lesbarer Positionsexport: Trage deine Positionen in die Vorlage ein oder erfasse sie manuell.', 'No readable positions export: enter your positions in the template or add them manually.', '没有可读取的持仓导出：请将持仓填入模板或手动添加。'],
  ['guide_chip_verified', 'Direkt', 'Direct', '直接'],
  ['guide_chip_unverified', 'Ungeprüft', 'Unverified', '未核实'],
  ['guide_chip_template', 'Vorlage', 'Template', '模板'],
  ['guide_legend', 'Direkt: Exportweg belegt. Ungeprüft: Weg und Format nicht bestätigt. Vorlage: Positionen selbst eintragen. Gelesen werden CSV, TXT und TSV sowie PDF-Abrechnungen von Trade Republic und Scalable (Käufe werden ergänzt).', 'Direct: export path confirmed. Unverified: path and format not confirmed. Template: enter positions yourself. Celex reads CSV, TXT and TSV, plus PDF statements from Trade Republic and Scalable (purchases are added).', '直接：导出路径已确认。未核实：路径与格式未确认。模板：自行填写持仓。支持 CSV、TXT、TSV，以及 Trade Republic 与 Scalable 的 PDF 结算单（买入将被追加）。'],
  ['import_err_transactions', 'Das ist eine Buchungsliste (Datum, Typ, Betrag), keine Positionsliste. Hier werden Bestände importiert: je Position eine Zeile mit Stückzahl. Buchungen importierst du unter Verlauf → Transaktionen, sobald ein Depot angelegt ist.', 'This is a list of bookings (date, type, amount), not a holdings list. This import reads holdings: one row per position with a quantity. Import bookings under History → Transactions once a portfolio exists.', '这是交易记录列表（日期、类型、金额），而非持仓列表。此处导入持仓：每个持仓一行并含数量。创建组合后，可在 历史 → 交易 中导入交易记录。'],
  ['import_err_pdf_empty', 'Im PDF wurden keine Käufe erkannt. Gelesen werden Abrechnungen von Trade Republic und Scalable mit Text (keine Scans). Für andere Broker nutze eine CSV-Datei oder die Vorlage.', 'No purchases found in the PDF. Celex reads Trade Republic and Scalable statements with text (no scans). For other brokers, use a CSV file or the template.', 'PDF 中未识别到买入。仅支持含文字（非扫描件）的 Trade Republic 与 Scalable 结算单。其他券商请使用 CSV 文件或模板。'],
  ['import_err_title', 'Import nicht möglich', 'Import not possible', '无法导入'],
  ['import_err_open_guide', 'Anleitung & Vorlage', 'Guide & template', '指南与模板'],
  ['import_err_manual', 'Manuell erfassen', 'Add manually', '手动添加'],
  ['import_err_open_transactions', 'Transaktionen öffnen', 'Open transactions', '打开交易'],
  ['import_err_dismiss', 'Schließen', 'Close', '关闭'],
  ['care_result_title', 'Ergebnis nach dem Import', 'Holding after import', '导入后持仓'],
];
export const SELF_SERVE_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
