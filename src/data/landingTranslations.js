// Start page (v125): device scene and the import steps; v129: hero screenshot and proof line.
const rows = [
  ['scene_alt', 'Celex-Übersicht des Beispieldepots auf einem Laptop', 'Celex overview of the sample portfolio on a laptop', '笔记本电脑上显示的 Celex 示例投资组合概览'],
  ['scene_caption', 'Bildschirm: echter Screenshot mit Beispieldaten. Szene: KI-generiert.', 'Screen: real screenshot with sample data. Scene: AI-generated.', '屏幕：使用示例数据的真实截图。场景：AI 生成。'],
  ['scene_lead', 'Celex rechnet auf deinem Gerät. Bestände, Käufe und Notizen liegen im Browser, nicht auf einem Server.', 'Celex does the maths on your device. Holdings, buys and notes stay in your browser, not on a server.', 'Celex 在你的设备上计算。持仓、买入记录和备注保存在浏览器中，而不是服务器上。'],
  ['dock_steps_label', 'So geht der Import', 'How the import works', '导入步骤'],
  ['dock_step_1', 'Im Broker den Depot- oder Positionsexport herunterladen.', 'Download the holdings or positions export from your broker.', '从券商下载持仓或仓位导出文件。'],
  ['dock_step_2', 'Datei hier ablegen oder auswählen.', 'Drop the file here or choose it.', '将文件拖放到此处或选择文件。'],
  ['dock_step_3', 'Vorschau prüfen und übernehmen.', 'Check the preview and confirm.', '检查预览并确认。'],
  // v129: screenshot beside the headline and the proof line under the buttons.
  ['hero_shot_label', 'Celex mit Beispieldaten', 'Celex with sample data', '使用示例数据的 Celex'],
  ['hero_shot_alt', 'Beispieldepot in Celex: Wertpapierwert 28.193 €, Gewinn seit Kauf, Verlauf der letzten drei Monate, Aufteilung in Aktien und ETFs, erwartete Dividenden je Monat', 'Sample portfolio in Celex: securities value €28,193, gain since cost, the last three months, split between stocks and ETFs, expected dividends per month', 'Celex 示例投资组合：证券价值 28,193 欧元、自成本以来收益、近三个月走势、股票与 ETF 占比及每月预期股息'],
  ['proof_label', 'Nachprüfbar', 'Verifiable', '可核实'],
  ['proof_oss', 'Open Source', 'Open source', '开源'],
  ['proof_oss_where', 'auf GitHub', 'on GitHub', '（GitHub）'],
  ['proof_free', 'Kostenlos.', 'Free.', '免费。'],
  ['proof_local', 'Daten bleiben im Browser', 'Data stays in your browser', '数据保存在浏览器中'],
  ['opens_new_tab', '(öffnet in neuem Tab)', '(opens in a new tab)', '（在新标签页中打开）'],
];
export const LANDING_TRANSLATIONS = Object.fromEntries(['de', 'en', 'zh'].map((lang, i) => [lang, Object.fromEntries(rows.map(row => [row[0], row[i + 1]]))]));
