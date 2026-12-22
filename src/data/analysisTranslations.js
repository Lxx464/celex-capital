const rows = [
  [
    "delete",
    "Entfernen",
    "Remove",
    "移除"
  ],
  [
    "cancel",
    "Abbrechen",
    "Cancel",
    "取消"
  ],
  [
    "journal_value",
    "Depotwert",
    "Portfolio value",
    "组合价值"
  ],
  [
    "journal_amount",
    "Betrag",
    "Amount",
    "金额"
  ],
  [
    "review_title",
    "Import prüfen",
    "Review import",
    "检查导入"
  ],
  [
    "review_hint",
    "Prüfe neue, geänderte und entfallende Positionen. Erst die Bestätigung ersetzt dein Depot. Den vorherigen Stand kannst du in den Einstellungen wiederherstellen.",
    "Review new, changed and removed positions. Confirmation replaces your portfolio. Restore the previous state in settings.",
    "检查新增、变更及移除的持仓。确认后才会替换组合，可在设置中恢复原状态。"
  ],
  [
    "review_change",
    "Änderung",
    "Change",
    "变化"
  ],
  [
    "review_new",
    "Neu",
    "New",
    "新增"
  ],
  [
    "review_changed",
    "Geändert",
    "Changed",
    "变更"
  ],
  [
    "review_unchanged",
    "Unverändert",
    "Unchanged",
    "未变"
  ],
  [
    "review_removed",
    "Entfällt",
    "Removed",
    "移除"
  ],
  [
    "review_edit",
    "Werte korrigieren",
    "Correct values",
    "更正数值"
  ],
  [
    "review_qty",
    "Stückzahl",
    "Quantity",
    "数量"
  ],
  [
    "review_price",
    "Kurs ({currency})",
    "Price ({currency})",
    "价格（{currency}）"
  ],
  [
    "review_buyCost",
    "Einstandswert ({currency})",
    "Cost basis ({currency})",
    "成本（{currency}）"
  ],
  [
    "review_invalid",
    "Prüfe Werte und doppelte Kennungen. Mindestens eine Position ist erforderlich.",
    "Check values and duplicate identifiers. At least one position is required.",
    "检查数值及重复标识，至少需一个持仓。"
  ],
  [
    "review_confirm",
    "Import bestätigen",
    "Confirm import",
    "确认导入"
  ],
  [
    "transactions_title",
    "Transaktionen",
    "Transactions",
    "交易"
  ],
  [
    "transactions_fees",
    "Gebühren",
    "Fees",
    "费用"
  ],
  [
    "transactions_hint",
    "Importiere Brokerbuchungen im unten beschriebenen Austauschformat. Käufe und Verkäufe ändern keine Depotstände automatisch. Geldflüsse werden nur auf Wunsch ins Journal übertragen; prüfe dort mögliche manuelle Duplikate.",
    "Import broker entries using the exchange format below. Trades do not automatically change portfolio states. Transfer cash flows to the journal explicitly and check for manual duplicates.",
    "按下述交换格式导入券商记录。交易不会自动更改组合状态。可手动将现金流同步至日志，并检查重复手动记录。"
  ],
  [
    "transactions_schema",
    "CSV-Format anzeigen",
    "Show CSV format",
    "查看CSV格式"
  ],
  [
    "transactions_types",
    "Typen: buy, sell, deposit, withdrawal, dividend, fee. Positive Beträge in EUR, Dezimalpunkt. Dividenden: Bruttobetrag, fee enthält alle Abzüge. Eindeutige Brokerreferenz als id; gleiche id wird ersetzt. Fremdwährungen zuerst korrekt in EUR umrechnen.",
    "Types: buy, sell, deposit, withdrawal, dividend, fee. Positive EUR amounts, decimal dot. Dividends: gross amount, fee includes all deductions. Use a unique broker reference as id; matching ids are replaced. Convert foreign currency amounts to EUR first.",
    "类型：buy、sell、deposit、withdrawal、dividend、fee。欧元正数及小数点。股息填写税前金额，fee含全部扣款。id为唯一券商参考号，相同id会替换。外币须先转换为欧元。"
  ],
  [
    "transactions_import",
    "Transaktions-CSV importieren",
    "Import transaction CSV",
    "导入交易CSV"
  ],
  [
    "transactions_sync",
    "Geldflüsse ins Journal übertragen",
    "Transfer flows to journal",
    "同步现金流至日志"
  ],
  [
    "transactions_format",
    "Ungültiges Transaktionsformat. Prüfe Spalten, EUR, Datum, Referenzen und positive Beträge; max. 5.000 Zeilen.",
    "Invalid transaction format. Check columns, EUR, dates, references and positive amounts; up to 5,000 rows.",
    "交易格式无效，请检查列、欧元、日期、标识及正数金额；最多5000行。"
  ],
  [
    "transactions_preview",
    "{count} Buchungen zur Prüfung; danach insgesamt {total}. Gleiche Referenzen ersetzen vorhandene Buchungen.",
    "Review {count} entries; resulting total {total}. Matching references replace existing entries.",
    "检查{count}条记录，合并后共{total}条。相同标识将替换已有记录。"
  ],
  [
    "transactions_synced",
    "Geldflüsse übertragen. Prüfe manuelle Duplikate und bestätige die Vollständigkeit im Journal erneut.",
    "Flows transferred. Check manual duplicates and confirm completeness in the journal again.",
    "现金流已同步，请检查手动重复项并重新确认日志完整性。"
  ],
  [
    "transactions_resync",
    "Buchung entfernt. Übertrage die Geldflüsse erneut, um auch das Journal zu aktualisieren.",
    "Entry removed. Transfer flows again to update the journal too.",
    "记录已移除，请重新同步现金流以更新日志。"
  ],
  [
    "transactions_records",
    "Buchungen prüfen",
    "Review entries",
    "查看记录"
  ],
  [
    "tx_buy",
    "Kauf",
    "Buy",
    "买入"
  ],
  [
    "tx_sell",
    "Verkauf",
    "Sell",
    "卖出"
  ],
  [
    "tx_deposit",
    "Einzahlung",
    "Deposit",
    "存入"
  ],
  [
    "tx_withdrawal",
    "Auszahlung",
    "Withdrawal",
    "取出"
  ],
  [
    "tx_dividend",
    "Dividende",
    "Dividend",
    "股息"
  ],
  [
    "tx_fee",
    "Gebühr",
    "Fee",
    "费用"
  ],
  [
    "risk_title",
    "Konzentration & Überschneidungen",
    "Concentration & overlap",
    "集中度与重叠"
  ],
  [
    "risk_coverage",
    "Abdeckung {pct}%",
    "Coverage {pct}%",
    "覆盖率{pct}%"
  ],
  [
    "risk_largest",
    "Größte direkte Position: {pct}% des Depotwerts.",
    "Largest direct position: {pct}% of portfolio value.",
    "最大直接持仓占组合价值{pct}%。"
  ],
  [
    "risk_hint",
    "Die Tabelle addiert direkte Positionen und hinterlegte Fondsbestandteile mit gleicher ISIN. Mehrere Quellen zeigen Überschneidungen. Unbekannte Fondsbestandteile bleiben unberücksichtigt; die Abdeckung ist keine Risikobewertung.",
    "The table combines direct positions and supplied fund constituents sharing an ISIN. Multiple sources indicate overlap. Unknown constituents are excluded; coverage is not a risk rating.",
    "表格合并相同ISIN的直接持仓与已提供基金成分。多个来源表示重叠，未知成分不计入；覆盖率不代表风险评级。"
  ],
  [
    "risk_data",
    "Fondsbestandteile verwalten",
    "Manage fund constituents",
    "管理基金成分"
  ],
  [
    "risk_schema",
    "CSV mit Fonds-ISIN, Bestandteil-ISIN, Gewicht in Prozent und Stichtag. Nutze bestätigte Anbieterangaben. Ein Import ersetzt die bisherige Liste; Teilbestände sind möglich.",
    "CSV with fund ISIN, constituent ISIN, percentage weight and date. Use verified provider data. Import replaces the existing list; partial holdings are supported.",
    "CSV包含基金ISIN、成分ISIN、百分比权重及日期。请使用经确认的提供方数据。导入会替换原列表，支持部分成分。"
  ],
  [
    "risk_import",
    "Fondsbestandteile importieren",
    "Import constituents",
    "导入基金成分"
  ],
  [
    "risk_dates",
    "Datenstände",
    "Data dates",
    "数据日期"
  ],
  [
    "risk_reset",
    "Bestandteile entfernen",
    "Remove constituents",
    "移除成分"
  ],
  [
    "risk_invalid",
    "Ungültige Liste: Prüfe Spalten, Datum, eindeutige ISIN-Paare und Gewichte (Summe je Fonds höchstens 100%).",
    "Invalid list: check columns, dates, unique ISIN pairs and weights (at most 100% per fund).",
    "列表无效：检查列、日期、唯一ISIN组合及权重（每只基金总和不超过100%）。"
  ],
  [
    "risk_sources",
    "Quellen",
    "Sources",
    "来源"
  ],
  [
    "change_title",
    "Wertänderung erklären",
    "Explain value change",
    "解释价值变化"
  ],
  [
    "change_hint",
    "Vergleicht zwei tatsächlich erfasste Bestände. Kurs- und Wechselkurseffekte werden nur getrennt, wenn beide Stände entsprechende Kursdaten enthalten. Die Stückzahländerung wird zum Endkurs bewertet.",
    "Compares two recorded holdings snapshots. Price and FX effects are separated only when both include the required quote data. Quantity changes are valued at the ending price.",
    "比较两个已记录持仓状态。仅当两者含相关行情数据时才区分价格及汇率影响。数量变化按期末价格计值。"
  ],
  [
    "change_start",
    "Von",
    "From",
    "开始"
  ],
  [
    "change_end",
    "Bis",
    "To",
    "结束"
  ],
  [
    "change_quantity",
    "Bestandsänderung",
    "Quantity change",
    "持仓数量变化"
  ],
  [
    "change_price",
    "Kurseffekt",
    "Price effect",
    "价格影响"
  ],
  [
    "change_fx",
    "Wechselkurseffekt",
    "FX effect",
    "汇率影响"
  ],
  [
    "change_combined",
    "Kurs / FX nicht getrennt",
    "Price / FX not separable",
    "无法区分价格与汇率"
  ],
  [
    "change_residual",
    "Nicht zugeordnet",
    "Unattributed",
    "未归因"
  ],
  [
    "change_flows",
    "Erfasste Netto-Einzahlungen (separat)",
    "Recorded net contributions (separate)",
    "已记录净投入（单列）"
  ],
  [
    "change_flows_note",
    "Die ersten fünf Beträge ergeben die Depotwertänderung. Einzahlungen sind zusätzlich zum Vergleich angegeben und werden nicht erneut addiert. Ohne Cashkonto lässt sich eine Stückzahländerung nicht eindeutig auf Einzahlungen oder interne Umschichtungen zurückführen.",
    "The first five amounts reconcile to the portfolio value change. Contributions are shown separately for comparison and are not added again. Without a cash account, quantity changes cannot be assigned uniquely to contributions or internal trades.",
    "前五项合计为组合价值变化，净投入单列比较，不重复相加。缺少现金账户时，数量变化无法唯一归因于投入或内部交易。"
  ],
  [
    "change_missing",
    "Für diese Auswertung fehlen zwei geeignete Depotstände im gewählten Zeitraum.",
    "Two suitable portfolio states are needed in the selected period.",
    "所选期间需要两个适用的组合状态。"
  ],
  [
    "notices_title",
    "Lokale Hinweise",
    "Local notices",
    "本地提示"
  ],
  [
    "notices_hint",
    "Hinweise werden nur in diesem Browser angezeigt. Die Schwellen kannst du selbst einstellen.",
    "Notices appear only in this browser. Adjust the thresholds below.",
    "提示仅在本浏览器显示，可自行设置阈值。"
  ],
  [
    "notices_stale",
    "{count} Positionen haben fehlgeschlagene, fehlende oder zu alte Kursabrufe.",
    "{count} positions have failed, missing or outdated quote requests.",
    "{count}个持仓行情获取失败、缺失或过期。"
  ],
  [
    "notices_flows",
    "Die Vollständigkeit deiner Geldflüsse ist noch nicht bestätigt.",
    "Cash flow completeness is not yet confirmed.",
    "尚未确认现金流完整性。"
  ],
  [
    "notices_targets",
    "{count} Anlageklassen überschreiten deine Abweichungsschwelle.",
    "{count} asset classes exceed your deviation threshold.",
    "{count}种资产类别超出偏差阈值。"
  ],
  [
    "notices_clear",
    "Keine Hinweise anhand deiner aktuellen Schwellen.",
    "No notices at your current thresholds.",
    "当前阈值下没有提示。"
  ],
  [
    "notices_settings",
    "Schwellen einstellen",
    "Set thresholds",
    "设置阈值"
  ],
  [
    "notices_age",
    "Maximales Kursabrufalter (Stunden)",
    "Maximum quote fetch age (hours)",
    "行情获取最大间隔（小时）"
  ],
  [
    "notices_deviation",
    "Zielabweichung (Prozentpunkte)",
    "Target deviation (percentage points)",
    "目标偏差（百分点）"
  ],
  [
    "report_title",
    "Depotbericht",
    "Portfolio report",
    "投资组合报告"
  ],
  [
    "report_open",
    "PDF-Bericht vorbereiten",
    "Prepare PDF report",
    "准备PDF报告"
  ],
  [
    "report_hint",
    "Prüfe Zeitraum und Vorschau. Im Druckdialog „Als PDF speichern“ wählen. Anonymisierung ersetzt Positionsnamen; der Datenschutzmodus verdeckt zusätzlich alle Beträge.",
    "Review the period and preview. Choose “Save as PDF” in the print dialog. Anonymization replaces position names; privacy mode also masks amounts.",
    "检查期间及预览，然后在打印对话框选择“另存为PDF”。匿名化替换持仓名称，隐私模式也隐藏金额。"
  ],
  [
    "report_anonymous",
    "Positionsnamen anonymisieren",
    "Anonymize position names",
    "匿名持仓名称"
  ],
  [
    "report_print",
    "Drucken / als PDF speichern",
    "Print / save as PDF",
    "打印／另存为PDF"
  ],
  [
    "report_basis",
    "Zeitraumauswertung aus lokal erfassten Depotständen und Geldflüssen. Renditen erscheinen nur bei bestätigter Vollständigkeit.",
    "Period analysis uses locally recorded states and cash flows. Returns require confirmed completeness.",
    "期间分析采用本地记录状态及现金流，收益率仅在确认完整后显示。"
  ],
  [
    "report_current",
    "Aktuell angezeigte Positionen",
    "Currently displayed holdings",
    "当前显示持仓"
  ],
  [
    "report_current_note",
    "Diese Positionsliste zeigt den aktuellen Anzeigestand, nicht rückwirkend die Zusammensetzung am Ende des Berichtszeitraums.",
    "This list shows the current display state, not the historical composition at the end of the report period.",
    "此列表为当前显示状态，不代表报告期末的历史持仓。"
  ],
  [
    "report_position",
    "Position {n}",
    "Position {n}",
    "持仓{n}"
  ],
  [
    "report_csv",
    "CSV",
    "CSV",
    "CSV"
  ],
  [
    "report_quotes",
    "Kursabfrage",
    "Quote request",
    "行情请求"
  ],
  [
    "report_manual",
    "Manuell",
    "Manual",
    "手动"
  ],
  [
    "report_footer",
    "Für deine Dokumentation. Keine Anlageberatung; keine Garantie für vollständige oder fehlerfreie Daten.",
    "For your records. Not investment advice; data completeness and accuracy are not guaranteed.",
    "用于个人记录，非投资建议，数据完整性及准确性不保证。"
  ]
];
export const ANALYSIS_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
