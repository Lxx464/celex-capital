// Release history shown in the Changelog modal. Newest entry first.
// Add a new entry here each time the "vN" version bump is committed.
// APP_VERSION lives in ./version.js (loaded with the first screen); re-exported here.
export { APP_VERSION } from './version';

export const CHANGELOG = [
  {
    version: 'v158',
    date: '2026-12-31',
    changes: {
      de: ['Neu: Vorabpauschale-Rechner. Er zeigt für mehrere ETFs zusammen, wie viel Steuer dein Broker Anfang 2027 abbucht. Ohne Anmeldung.'],
      en: ['New: a Vorabpauschale calculator. It shows for several ETFs at once how much tax your German broker collects in early 2027. Without an account.'],
      zh: ['新增：德国基金预提税（Vorabpauschale）计算器。可同时计算多只 ETF 在 2027 年初由德国券商代扣的税额，无需注册。'],
    },
  },
  {
    version: 'v157',
    date: '2026-12-27',
    changes: {
      de: ['Karten und Fenster haben in Chrome und Edge weichere Ecken, wie bei Apple. Gedrückte Knöpfe reagieren auch bei reduzierter Bewegung sichtbar.'],
      en: ['Cards and windows have smoother corners in Chrome and Edge, like Apple’s. Pressed buttons react visibly even with reduced motion.'],
      zh: ['在 Chrome 和 Edge 中，卡片和窗口采用类似 Apple 的更平滑圆角。即使开启减弱动态效果，按下按钮时也有明显反馈。'],
    },
  },
  {
    version: 'v156',
    date: '2026-12-26',
    changes: {
      de: ['Zwischen dem laufenden Kursband und dem Seitentitel ist wieder Platz.'],
      en: ['There is room again between the running price band and the page title.'],
      zh: ['滚动行情栏与页面标题之间恢复了间距。'],
    },
  },
  {
    version: 'v155',
    date: '2026-12-26',
    changes: {
      de: [
        'Neues Aussehen nach Apples Vorbild: große Überschriften, ruhige Karten ohne Rahmen, abgerundete Knöpfe und eine Leiste oben, die beim Scrollen zu Glas wird.',
        'Am Handy schwebt die Navigation als Glasleiste über dem Inhalt, die Suche hat daneben einen eigenen Knopf. Fenster gleiten von unten herein.',
        'Zahlen stehen jetzt in derselben Schrift wie der Text und bleiben in Tabellen genau untereinander. Eine Schriftdatei weniger zu laden.',
        'Startseite, Anleitungen, Rechner und das Bild zum Teilen passen zum neuen Aussehen.',
        'Mit „Transparenz reduzieren“ oder „Kontrast erhöhen“ zeigt Celex feste Flächen statt Glas.',
      ],
      en: [
        'A new look modelled on Apple: large titles, calm cards without frames, rounded buttons and a top bar that turns to glass as you scroll.',
        'On phones the navigation floats above the content as a glass bar, with search as its own button beside it. Windows slide in from the bottom.',
        'Figures now use the same typeface as the text and still line up in tables. One font less to download.',
        'The start page, guides, calculators and the share image match the new look.',
        'With “Reduce transparency” or “Increase contrast” Celex shows solid surfaces instead of glass.',
      ],
      zh: [
        '参考 Apple 设计的全新外观：大标题、无边框的简洁卡片、圆角按钮，滚动时顶部栏变为玻璃效果。',
        '在手机上，导航以玻璃栏的形式悬浮于内容之上，旁边是独立的搜索按钮；窗口从底部滑入。',
        '数字现在与正文使用同一字体，在表格中依然对齐，并且少加载一个字体文件。',
        '首页、导入指南、计算器和分享图片均已采用新外观。',
        '开启“降低透明度”或“增强对比度”后，Celex 会以实色表面代替玻璃效果。',
      ],
    },
  },
  {
    version: 'v154',
    date: '2026-12-26',
    changes: {
      de: [
        'Besser lesbar am Handy: größere Schrift, und beim Tippen in ein Feld zoomt das iPhone nicht mehr hinein.',
        'Celex richtet sich nach deinen Geräteeinstellungen: Eine größere Schrift im Browser vergrößert auch die App, „Kontrast erhöhen“ macht Texte und Linien deutlicher.',
        'Das Menü „Mehr“ lässt sich nach unten wegwischen. Als App auf dem iPhone bleibt der Inhalt unter der Statusleiste und über dem unteren Rand frei.',
        'Pro Ansicht gibt es nur noch einen hervorgehobenen Knopf in der Demo, und ⌘Z oder Strg+Z nimmt Änderungen zurück.',
      ],
      en: [
        'Easier to read on phones: larger text, and iPhones no longer zoom in when you tap a field.',
        'Celex follows your device settings: a larger browser text size enlarges the app too, and “Increase contrast” makes text and lines clearer.',
        'The “More” menu can be swiped down to close it. Installed on an iPhone, the content stays clear of the status bar and the bottom edge.',
        'The demo highlights only one button per view, and ⌘Z or Ctrl+Z undoes changes.',
      ],
      zh: [
        '手机上更易阅读：文字更大，在 iPhone 上点按输入框时页面不再放大。',
        'Celex 会遵循设备设置：调大浏览器文字时应用也随之放大，“增强对比度”会让文字和线条更清晰。',
        '“更多”菜单可向下滑动关闭。作为应用安装在 iPhone 上时，内容不再被状态栏和屏幕底部遮挡。',
        '演示中每个页面只突出一个按钮，并可用 ⌘Z 或 Ctrl+Z 撤销更改。',
      ],
    },
  },
  {
    version: 'v153',
    date: '2026-12-26',
    changes: {
      de: [
        'Behoben: Beim Wechsel des Zeitraums zeigte das Diagramm einen Moment lang die alte Linie mit den neuen Datumsangaben.',
        'Behoben: Direkt nach dem Öffnen gingen Klicks kurz ins Leere, während der Ladebildschirm ausblendete.',
        'Behoben: Unerwartete Fehler in der App werden jetzt vollständig gemeldet, weiterhin ohne Depotdaten.',
      ],
      en: [
        'Fixed: when you changed the period, the chart briefly showed the old line with the new dates.',
        'Fixed: right after opening, clicks were lost for a moment while the loading screen faded out.',
        'Fixed: unexpected errors in the app are now all reported, still without portfolio data.',
      ],
      zh: [
        '修复：切换时间范围时，图表会短暂显示旧曲线和新日期。',
        '修复：刚打开应用时，加载画面淡出期间的点击会短暂失效。',
        '修复：应用中的意外错误现在会完整上报，仍不包含投资组合数据。',
      ],
    },
  },
  {
    version: 'v152',
    date: '2026-12-24',
    changes: {
      de: [
        'Verbessert: Nutzungsbedingungen und Datenschutzerklärung überarbeitet. Die Haftung hat einen eigenen Abschnitt, und Kursabrufe, Speicherung und Empfänger sind genauer beschrieben.',
        'Verbessert: Fehlerberichte weisen Sentry jetzt an, keine IP-Adresse abzuleiten.',
        'Verbessert: Der Server leitet nur noch die Yahoo-Abrufe weiter, die Celex braucht.',
      ],
      en: [
        'Improved: revised terms of use and privacy policy. Liability has its own section, and price lookups, storage and recipients are described more precisely.',
        'Improved: error reports now tell Sentry not to infer an IP address.',
        'Improved: the server only forwards the Yahoo requests Celex needs.',
      ],
      zh: [
        '改进：修订了使用条款和隐私政策。责任条款单独成节，并更准确地说明了行情查询、存储和数据接收方。',
        '改进：错误报告现在会要求 Sentry 不推断 IP 地址。',
        '改进：服务器只转发 Celex 所需的 Yahoo 请求。',
      ],
    },
  },
  {
    version: 'v151',
    date: '2026-12-24',
    changes: {
      de: ['Verbessert: Der grüne Punkt vor der ersten Zeile der Startseite ist entfernt.'],
      en: ['Improved: removed the green dot in front of the first line on the start page.'],
      zh: ['改进：移除了首页第一行文字前的绿色圆点。'],
    },
  },
  {
    version: 'v150',
    date: '2026-12-23',
    changes: {
      de: ['Behoben: Wer Celex selbst betreibt und im Heimnetz ohne HTTPS öffnet, kann jetzt weitere Depots, Journaleinträge, Sparziele und Sparpläne anlegen. Auch das Kopieren von Text geht dort.'],
      en: ['Fixed: if you host Celex yourself and open it in your home network without HTTPS, you can now add further portfolios, journal entries, savings goals and savings plans. Copying text works there too.'],
      zh: ['修复：自行部署 Celex 并在家庭网络中不使用 HTTPS 打开时，现在可以新建更多投资组合、日志记录、储蓄目标和储蓄计划，复制文本也可正常使用。'],
    },
  },
  {
    version: 'v149',
    date: '2026-12-23',
    changes: {
      de: ['Verbessert: Die Frage zur Nutzungsstatistik steht am Computer jetzt als schmale Leiste unten und verdeckt das Bild der Startseite nicht mehr.'],
      en: ['Improved: on computers the question about usage statistics is now a slim strip at the bottom and no longer covers the picture on the start page.'],
      zh: ['改进：在电脑上，使用统计的询问现在是底部的窄条，不再遮挡首页图片。'],
    },
  },
  {
    version: 'v148',
    date: '2026-12-23',
    changes: {
      de: [
        'Verbessert: Verlauf, Simulation und Dividenden zeigen jetzt Hilfslinien mit runden Werten. Verlauf und Simulation nennen auch Daten und Jahre dazwischen.',
        'Verbessert: Der letzte Stand ist im Verlauf markiert, die Simulation zeigt die Spanne zwischen den Szenarien als Fläche.',
        'Verbessert: Anteile und Beträge der Allokation stehen in Spalten untereinander.',
        'Verbessert: Die Übersicht zeigt den Wert größer, die Aufteilung daneben und Top-Positionen direkt unter dem Verlauf.',
        'Verbessert: Die Startseite zeigt ein neues Hauptbild mit Verlauf, Aufteilung und Dividenden und den Laptop größer und heller. Der Beispielverlauf der Demo schwankt jetzt wie ein echtes Depot.',
      ],
      en: [
        'Improved: history, simulation and dividends now show guide lines at round values. History and simulation also name the dates and years in between.',
        'Improved: the history marks the latest value, and the simulation shades the range between the scenarios.',
        'Improved: shares and amounts of the allocation line up in columns.',
        'Improved: the overview shows the value larger, the split beside it and the top positions right below the history.',
        'Improved: the start page has a new main picture with history, allocation and dividends, and a larger, brighter laptop. The sample history of the demo now moves up and down like a real portfolio.',
      ],
      zh: [
        '改进：走势、模拟和股息图表现在显示整数刻度的参考线，走势和模拟还会标出中间的日期和年份。',
        '改进：走势图会标记最新数值，模拟图以阴影显示各情景之间的范围。',
        '改进：资产配置的占比和金额按列对齐。',
        '改进：概览以更大字号显示总值，旁边显示配置占比，主要持仓紧接在走势图下方。',
        '改进：首页主图现在展示走势、资产配置和股息，笔记本电脑画面更大、更明亮。演示的示例走势现在像真实投资组合一样有涨有跌。',
      ],
    },
  },
  {
    version: 'v147',
    date: '2026-12-23',
    changes: {
      de: [
        'Verbessert: Knöpfe haben überall dieselbe Schrift und Form. Sie sind besser lesbar und leichter zu treffen.',
        'Verbessert: Der Wechsel zwischen den Beispieldepots der Demo ist größer und klarer.',
      ],
      en: [
        'Improved: buttons share one typeface and shape everywhere. They are easier to read and to hit.',
        'Improved: the switch between the sample portfolios of the demo is larger and clearer.',
      ],
      zh: [
        '改进：所有按钮采用统一的字体和形状，更易阅读，也更容易点击。',
        '改进：演示中切换示例投资组合的控件更大、更清晰。',
      ],
    },
  },
  {
    version: 'v146',
    date: '2026-12-23',
    changes: {
      de: [
        'Verbessert: Am Handy stehen deine Zahlen jetzt ganz oben. Kennzahlen und Hinweise folgen kompakter darunter.',
        'Neu: Du kannst Depots umbenennen und löschen.',
        'Verbessert: Von Hand eingetippte Positionen bleiben beim Neuladen und Zurückgehen erhalten, solange der Tab offen ist.',
        'Verbessert: Regler und Ergebnis der Simulation stehen am Handy näher zusammen, viele Knöpfe sind größer.',
        'Neu: Das Kursband lässt sich anhalten.',
        'Verbessert: Die Startseite nennt den Namen, zeigt ein neues Bild und lädt schneller. „Aktuelle Kurse“ ersetzt „Live-Kurse“, weil manche Börsen verzögert sind, XETRA rund 15 Minuten.',
        'Neu: Hilfeseiten zum CSV-Export von Trade Republic, zum Vergleich mit Parqet und zum Tracken ohne Anmeldung.',
        'Behoben: Tabellen der Hilfeseiten brechen am Handy nicht mehr mitten im Wort um.',
      ],
      en: [
        'Improved: on phones your numbers now come first. Key figures and notes follow below in a more compact form.',
        'New: you can rename and delete portfolios.',
        'Improved: positions typed in by hand survive a reload or going back while the tab is open.',
        'Improved: on phones the controls and the result of the simulation are closer together, and many buttons are larger.',
        'New: you can pause the price ticker.',
        'Improved: the start page shows the name and a new picture and loads faster. It now says "current prices" instead of "live prices", because some exchanges are delayed, XETRA by about 15 minutes.',
        'New: help pages on the Trade Republic CSV export, the comparison with Parqet and tracking without an account.',
        'Fixed: tables on the help pages no longer break in the middle of a word on phones.',
      ],
      zh: [
        '改进：在手机上，你的数据现在显示在最上方，关键指标和提示以更紧凑的形式排在下方。',
        '新增：可以重命名和删除投资组合。',
        '改进：手动输入的持仓在刷新或返回后仍会保留，只要标签页未关闭。',
        '改进：在手机上，模拟的调节项与结果更靠近，许多按钮也更大。',
        '新增：可以暂停行情滚动条。',
        '改进：首页显示名称和新图片，加载更快。“最新价格”取代“实时价格”，因为部分交易所有延迟，XETRA 约 15 分钟。',
        '新增：关于 Trade Republic CSV 导出、与 Parqet 对比以及无需注册使用的帮助页面（英文和德文）。',
        '修复：帮助页面的表格在手机上不再在单词中间断行。',
      ],
    },
  },
  {
    version: 'v145',
    date: '2026-12-22',
    changes: {
      de: [
        'Neu: Vier kostenlose Rechner ohne Anmeldung: Durchschnittskurs, Dividenden mit deutscher Steuer, Rebalancing und ETF-Sparplan.',
        'Neu: Drei weitere Beispieldepots in der Demo: ETF, Dividenden und Tech. Du wechselst direkt in der Demo oder öffnest sie über einen eigenen Link.',
        'Neu: Rechner und Beispieldepots haben eigene Übersichtsseiten auf Deutsch und Englisch.',
      ],
      en: [
        'New: four free calculators without sign-up: average share price, dividend income, portfolio rebalancing and savings plan.',
        'New: three more sample portfolios in the demo: ETF, dividends and tech. Switch inside the demo or open each one with its own link.',
        'New: calculators and sample portfolios have their own overview pages in German and English.',
      ],
      zh: [
        '新增：四个免费计算器，无需注册：平均成本价、股息收入、投资组合再平衡和定投计划（英文和德文）。',
        '新增：演示中增加三个示例组合：ETF、股息和科技。可在演示中直接切换，也可通过各自的链接打开。',
        '新增：计算器和示例组合有各自的概览页面（英文和德文）。',
      ],
    },
  },
  {
    version: 'v144',
    date: '2026-12-22',
    changes: {
      de: [
        'Neu: Das Diagramm zeigt schon am ersten Tag einen Verlauf, geschätzt aus früheren Kursen. Sobald genug eigene Depotstände gespeichert sind, zeigt es diese.',
        'Behoben: Käufe zählen im geschätzten Verlauf und im Journal nicht mehr als Gewinn. Aktiensplits werden berücksichtigt.',
        'Verbessert: Die Simulation rechnet mit der Dividendenrendite deines Depots statt mit festen 3,5 %. Du kannst weiter einen eigenen Wert eintragen.',
        'Verbessert: Dividenden stehen in den Monaten, in denen sie zuletzt gezahlt wurden, mit den echten Beträgen. Auch der laufende Monat zählt für die nächste Auszahlung.',
        'Verbessert: Die Summe über mehrere Depots nutzt für alle Depots aktuelle Kurse.',
        'Verbessert: „Heute“ enthält jetzt auch die Änderung des Wechselkurses.',
        'Behoben: Branchen und deutsche Nachrichten zu deinen Aktien werden wieder geladen.',
        'Behoben: Netflix, Linde, Accenture, Spotify und andere Firmen gelten als Aktie, nicht als ETF.',
        'Behoben: „Erfasste Auszahlungen“ zählt auch Dividenden aus importierten Buchungen.',
        'Verbessert: Kurse werden gesammelt abgerufen. Das braucht deutlich weniger Abfragen.',
      ],
      en: [
        'New: the chart shows a line from the first day, estimated from past prices. Once enough of your own portfolio values are recorded, it shows those.',
        'Fixed: purchases no longer count as gains in the estimated chart and in the journal. Share splits are taken into account.',
        'Improved: the simulation uses the dividend yield of your portfolio instead of a fixed 3.5%. You can still enter your own value.',
        'Improved: dividends appear in the months in which they were last paid, with the real amounts. The current month counts for the next payout, too.',
        'Improved: the total over several portfolios uses current prices for all of them.',
        'Improved: "Today" now includes the change in the exchange rate.',
        'Fixed: sectors and German news about your shares load again.',
        'Fixed: Netflix, Linde, Accenture, Spotify and other companies count as shares, not as ETFs.',
        'Fixed: "Recorded payouts" also counts dividends from imported bookings.',
        'Improved: prices are fetched together. This takes far fewer requests.',
      ],
      zh: [
        '新增：图表从第一天起即可显示走势，根据历史价格估算。当记录到足够的组合数值后，将显示这些数值。',
        '修复：买入在估算走势和日志中不再计为收益，并已考虑股票拆分。',
        '改进：模拟使用你投资组合的股息率，而非固定的 3.5%。你仍可输入自己的数值。',
        '改进：股息按最近一次实际派发的月份和金额显示。当前月份也计入下一次派息。',
        '改进：多个组合的合计对所有组合使用当前价格。',
        '改进：“今日”现在也包含汇率变化。',
        '修复：行业信息和股票的德语新闻可再次加载。',
        '修复：Netflix、Linde、Accenture、Spotify 等公司归为股票，而非 ETF。',
        '修复：“已录发放”也计入导入交易记录中的股息。',
        '改进：价格一并获取，所需请求大幅减少。',
      ],
    },
  },
  {
    version: 'v143',
    date: '2026-12-22',
    changes: {
      de: [
        'Neu: Celex berechnet deinen Bestand aus dem Transaktionsexport, zum Beispiel von Trade Republic, Scalable Capital, Trading 212 und Revolut. Passen die Buchungen einer Position nicht zusammen, nennt Celex sie, statt zu raten.',
        'Neu: Kennt Celex die Spalten einer Datei nicht, ordnest du sie einmal selbst zu. Die nächste Datei mit denselben Spalten wird direkt gelesen.',
        'Neu: Die Übersicht erinnert dich ab und zu an eine Sicherung, weil deine Daten nur in deinem Browser liegen.',
        'Neu: „Positionen hinzufügen“ öffnet jetzt ein Fenster mit manueller Eingabe, Datei und Broker-Suche statt nur die Anleitung.',
        'Verbessert: Mehr Spaltennamen werden erkannt, etwa von ING, comdirect, DEGIRO und Consorsbank. Summenzeilen zählen nicht mehr als Position.',
        'Behoben: Auszüge von Interactive Brokers werden auch auf Deutsch gelesen und zeigen Kurs, Name und ISIN.',
        'Behoben: Der Knopf „Celex zum Import öffnen“ in den Anleitungen führt jetzt direkt zum Import.',
      ],
      en: [
        'New: Celex works out your holdings from the transaction export, for example from Trade Republic, Scalable Capital, Trading 212 and Revolut. If the bookings of a position do not add up, Celex names it instead of guessing.',
        'New: if Celex does not know the columns of a file, you match them yourself once. The next file with the same columns is read directly.',
        'New: the overview reminds you of a backup now and then, because your data exists only in your browser.',
        'New: "Add positions" now opens a window with manual entry, file and broker search instead of just the guide.',
        'Improved: more column names are recognised, for example from ING, comdirect, DEGIRO and Consorsbank. Totals rows no longer count as a position.',
        'Fixed: Interactive Brokers statements are also read in German and show price, name and ISIN.',
        'Fixed: the "Open Celex to import" button in the guides now leads straight to the import.',
      ],
      zh: [
        '新增：Celex 可根据交易导出计算你的持仓，例如 Trade Republic、Scalable Capital、Trading 212 和 Revolut。若某个持仓的记录前后不符，Celex 会指出，而不会猜测。',
        '新增：若 Celex 不认识文件中的列，你只需自行匹配一次。之后相同列的文件会直接读取。',
        '新增：由于数据只保存在你的浏览器中，概览页会不时提醒你备份。',
        '新增：“添加持仓”现在会打开一个窗口，提供手动录入、文件导入和券商查找，而不只是指南。',
        '改进：可识别更多列名，例如 ING、comdirect、DEGIRO 和 Consorsbank。合计行不再被当作持仓。',
        '修复：Interactive Brokers 的德语报表现在也能读取，并显示价格、名称和 ISIN。',
        '修复：指南中的导入按钮现在直接进入导入步骤。',
      ],
    },
  },
  {
    version: 'v142',
    date: '2026-12-22',
    changes: {
      de: [
        'Behoben: Bei jeder Kursaktualisierung wurde die ganze Seite mehrmals neu berechnet. Das konnte beim Scrollen kurz ruckeln.',
        'Behoben: Die Positionstabelle scrollt flüssiger, auch mit der Maus über der Tabelle und mit vielen Positionen.',
        'Behoben: Die News-Liste sprang, wenn die Maus auf einer Meldung am Rand lag.',
        'Behoben: Fehlte für ein Wertpapier der Kurs, sprang die ganze Seite bei jeder Kursaktualisierung kurz hoch und wieder runter.',
        'Verbessert: Diagramm, Dividenden und Statusleiste bleiben während der Kursaktualisierung ruhig stehen.',
        'Verbessert: Auf der Startseite scrollt Safari jetzt selbst, und die Bildlaufleiste springt beim Scrollen nicht mehr.',
      ],
      en: [
        'Fixed: every price refresh recalculated the whole page several times, which could make scrolling stutter.',
        'Fixed: the positions table scrolls more smoothly, also with the pointer over the table and with many positions.',
        'Fixed: the news list jumped when the pointer was on a headline at the edge.',
        'Fixed: when a price was missing for one security, the whole page jumped up and down with every price refresh.',
        'Improved: the chart, dividends and status bar stay still during a price refresh.',
        'Improved: on the start page Safari now does its own scrolling, and the scrollbar no longer jumps.',
      ],
      zh: [
        '修复：每次更新行情时整个页面会被重复计算多次，滚动时可能出现卡顿。',
        '修复：持仓表格滚动更流畅，即使鼠标停在表格上或持仓较多时也一样。',
        '修复：当鼠标位于边缘的新闻标题上时，新闻列表会跳动。',
        '修复：某只证券缺少行情时，每次更新行情整个页面都会上下跳动。',
        '改进：更新行情时，图表、股息和状态栏保持不动。',
        '改进：首页在 Safari 中改用浏览器自身的滚动，滚动条也不再跳动。',
      ],
    },
  },
  {
    version: 'v141',
    date: '2026-12-22',
    changes: {
      de: ['Neu gestaltet: Statt des großen Schriftzugs steht in der Fußzeile der Startseite jetzt eine feine Linie, die klein „CELEX“ schreibt. Die Fußzeile ist dadurch ruhiger und kürzer.'],
      en: ['Redesigned: instead of the large lettering, the start page footer now has a fine line that spells a small "CELEX". This makes the footer calmer and shorter.'],
      zh: ['重新设计：首页页脚的大号字样换成了一条细线，线上以小字写出“CELEX”。页脚因此更安静、更短。'],
    },
  },
  {
    version: 'v140',
    date: '2026-12-22',
    changes: {
      de: ['Behoben: Bei PDF-Belegen, die unkomprimiert gespeichert sind oder dieselbe Seite doppelt enthalten, wurde die Stückzahl verdoppelt. Jeder Kauf zählt jetzt nur einmal.'],
      en: ['Fixed: PDF statements that are saved uncompressed or contain the same page twice had their quantity doubled. Each purchase now counts once.'],
      zh: ['修复：未压缩保存或包含重复页面的 PDF 单据，其数量会被重复计算。现在每笔买入只计算一次。'],
    },
  },
  {
    version: 'v139',
    date: '2026-12-22',
    changes: {
      de: [
        'Behoben: „Wiederherstellen“ konnte nach dem ersten Import das ganze Depot löschen. Der Knopf erscheint nur noch, wenn es einen früheren Stand gibt, und fragt vorher nach.',
        'Behoben: Am Handy lag der Statistik-Hinweis über dem Knopf „Import bestätigen“. Bei offenen Fenstern ist er jetzt ausgeblendet.',
        'Behoben: „1.200“ wurde in Zahlenfeldern als 1,2 gelesen. Zahlenfelder verstehen jetzt Punkt und Komma so, wie es in deiner Sprache üblich ist.',
        'Behoben: Aus PDF-Belegen von Trade Republic und Scalable Capital wurde der Kurs als Stückzahl gelesen. Auch englische Belege, Sparpläne, Saveback und Round-up werden jetzt erkannt.',
        'Behoben: Fehlt bei einer Position der Kaufkurs, zählte ihr ganzer Wert als Gewinn. Jetzt steht dort „Kaufkurs fehlt“, und sie bleibt beim Gewinn außen vor.',
        'Behoben: Der Vergleich mit MSCI World und S&P 500 nutzte Dollar-Kurse. Er rechnet jetzt mit ETFs in Euro.',
        'Behoben: Das Kursband zeigte bis zum ersten Abruf alte Beispielkurse. Jetzt steht dort „—“.',
        'Behoben: In der Positionstabelle sind Bearbeiten und Löschen auf dem Laptop immer sichtbar.',
      ],
      en: [
        'Fixed: "Restore" could delete the whole portfolio after a first import. The button now only appears when there is an earlier state, and it asks first.',
        'Fixed: on phones the statistics notice covered the "Confirm import" button. It is now hidden while a window is open.',
        'Fixed: number fields read "1.200" as 1.2 in German. They now understand points and commas the way your language uses them.',
        'Fixed: in PDF statements from Trade Republic and Scalable Capital the price was read as the quantity. English statements, savings plans, Saveback and Round up are now recognised too.',
        'Fixed: a position without a buy price counted its whole value as a gain. It now says "No buy price" and is left out of the gain.',
        'Fixed: the comparison with MSCI World and S&P 500 used dollar prices. It now uses ETFs priced in euros.',
        'Fixed: the ticker showed old sample prices until the first update. It now shows "—".',
        'Fixed: Edit and Delete in the positions table are always visible on laptops.',
      ],
      zh: [
        '修复：首次导入后点击“恢复”可能会删除整个投资组合。现在只有存在较早的数据时才显示该按钮，并会先询问确认。',
        '修复：在手机上，统计提示会遮挡“确认导入”按钮。现在打开窗口时会隐藏该提示。',
        '修复：德语界面的数字输入框把“1.200”读成 1.2。现在会按照所选语言的习惯识别小数点和逗号。',
        '修复：读取 Trade Republic 和 Scalable Capital 的 PDF 单据时，价格被当成了数量。现在也能识别英文单据、储蓄计划、Saveback 和 Round up。',
        '修复：缺少买入价的持仓会把全部市值算作收益。现在会显示“缺少买入价”，并且不计入收益。',
        '修复：与 MSCI World 和 S&P 500 的对比使用了美元价格。现在改用以欧元计价的 ETF。',
        '修复：行情滚动条在首次更新前显示旧的示例价格。现在显示“—”。',
        '修复：在笔记本电脑上，持仓表中的编辑和删除按钮现在始终可见。',
      ],
    },
  },
  {
    version: 'v138',
    date: '2026-12-22',
    changes: {
      de: [
        'Neu gestaltet: Die Fußzeile ist ruhiger und kürzer. Statt der Wellenlinien steht dort jetzt „CELEX“ aus Punkten, das X ist das Celex-Zeichen.',
        'Auf dem Handy stehen die Links in zwei Spalten, die Fußzeile der Startseite ist dadurch deutlich kürzer.',
        'In der Fußzeile findest du jetzt auch den Quellcode auf GitHub.',
      ],
      en: [
        'Redesigned: the footer is calmer and shorter. Instead of the wavy lines it now shows "CELEX" in dots, and the X is the Celex mark.',
        'On phones the links sit in two columns, which makes the start page footer much shorter.',
        'The footer now also links to the source code on GitHub.',
      ],
      zh: [
        '重新设计：页脚更简洁、更短。原来的波浪线换成了由圆点组成的“CELEX”，其中的 X 就是 Celex 标志。',
        '在手机上，链接分两列显示，首页页脚因此明显变短。',
        '页脚现在也提供 GitHub 源代码链接。',
      ],
    },
  },
  {
    version: 'v137',
    date: '2026-12-22',
    changes: {
      de: ['Behoben: Am Computer verdeckt die Tabelle in der Import-Vorschau den Knopf „Import bestätigen“ nicht mehr.'],
      en: ['Fixed: on computers, the table in the import preview no longer covers the "Confirm import" button.'],
      zh: ['修复：在电脑上，导入预览中的表格不再遮挡“确认导入”按钮。'],
    },
  },
  {
    version: 'v136',
    date: '2026-12-22',
    changes: {
      de: [
        'Neu: Jede Sprache hat ihre feste Adresse. celexstrategy.com und die Demo dort sind deutsch, celexstrategy.com/en ist englisch. Deine gespeicherte Sprache und dein eigenes Depot bleiben, wie sie sind.',
        'Neu: Oben und in der Fußzeile wechselst du auf der Startseite und in der Demo direkt zwischen Deutsch und Englisch.',
        'Neu: Alle Import-Anleitungen stehen auf einer Übersichtsseite. Du erreichst sie über die Fußzeile, den Import und die Hilfe in der App.',
        'Impressum und Datenschutz lassen sich mit einem Klick auf Deutsch oder Englisch lesen.',
      ],
      en: [
        'New: each language has its own address. celexstrategy.com and its demo are in German, celexstrategy.com/en is in English. Your saved language and your own portfolio stay as they are.',
        'New: on the start page and in the demo you can switch between German and English at the top and in the footer.',
        'New: all import guides are listed on one overview page. You reach it from the footer, the import and the help inside the app.',
        'The imprint and the privacy policy can be read in German or English with one click.',
      ],
      zh: [
        '新增：每种语言都有固定网址。celexstrategy.com 及其演示为德语，celexstrategy.com/en 为英语。你保存的语言和自己的投资组合保持不变。',
        '新增：在首页和演示中，可通过顶部和页脚直接切换德语和英语。',
        '新增：所有导入指南集中在一个概览页面，可从页脚、导入页面和应用内帮助进入。',
        '版权信息和隐私政策可一键切换德语或英语阅读。',
      ],
    },
  },
  {
    version: 'v135',
    date: '2026-12-22',
    changes: {
      de: [
        'Behoben: Wenn ein Papier nicht über seine ISIN gefunden wird, zeigt Celex nicht mehr den Kurs eines ähnlich benannten Wertpapiers. Alphabet A bekam zum Beispiel den Kurs eines ETFs. Passt nichts sicher, bleibt der Kurs aus deiner Datei stehen.',
        'Neu: In der Import-Vorschau siehst und wählst du die Währung der Datei. Beträge in Dollar und anderen Währungen werden zum aktuellen Wechselkurs in Euro umgerechnet. Bisher wurden Kaufpreise in Dollar als Euro gespeichert.',
        'Hast du früher eine Datei in Dollar importiert, zum Beispiel von Fidelity, Schwab oder Interactive Brokers? Importiere sie bitte einmal neu mit „Bestand ersetzen“, damit Einstand und Gewinn stimmen.',
        'Behoben: Transaktionslisten, zum Beispiel von Scalable Capital oder Trade Republic, werden erkannt und nicht mehr als Bestand übernommen. Vorher konnten Verkäufe und stornierte Aufträge als Positionen im Depot landen.',
        'EUWAX Gold II, Alphabet A, TSMC und Roche bekommen jetzt über ihre ISIN einen Kurs.',
      ],
      en: [
        'Fixed: when a security is not found by its ISIN, Celex no longer shows the price of one with a similar name. Alphabet A, for example, got the price of an ETF. If nothing fits for certain, the price from your file stays.',
        'New: the import preview shows the currency of the file and lets you choose it. Amounts in dollars and other currencies are converted to euros at the current exchange rate. Until now, purchase prices in dollars were stored as euros.',
        'Did you import a file in dollars before, for example from Fidelity, Schwab or Interactive Brokers? Please import it once more with "Replace holdings", so that cost basis and gain are right.',
        'Fixed: transaction lists, for example from Scalable Capital or Trade Republic, are recognised and no longer imported as holdings. Before, sales and cancelled orders could end up as positions.',
        'EUWAX Gold II, Alphabet A, TSMC and Roche now get a price by their ISIN.',
      ],
      zh: [
        '修复：无法通过 ISIN 找到证券时，Celex 不再显示名称相似证券的价格。例如 Alphabet A 曾显示某只 ETF 的价格。若无法确定匹配，则保留你文件中的价格。',
        '新增：导入预览会显示文件的币种，并可由你选择。美元及其他货币的金额按当前汇率换算为欧元。此前，美元买入价被当作欧元保存。',
        '你之前导入过美元文件吗（例如来自 Fidelity、Schwab 或 Interactive Brokers）？请使用“替换持仓”重新导入一次，以便成本和盈亏正确。',
        '修复：可识别交易列表（例如来自 Scalable Capital 或 Trade Republic），不再作为持仓导入。此前，卖出和已取消的订单可能被当作持仓。',
        'EUWAX Gold II、Alphabet A、台积电和罗氏现在可通过 ISIN 获取价格。',
      ],
    },
  },
  {
    version: 'v134',
    date: '2026-12-22',
    changes: {
      de: [
        'Behoben: Auf dem Handy werden Beträge nicht mehr abgeschnitten oder umgebrochen, zum Beispiel im Journal, in der Simulation und bei den Positionen.',
        'Behoben: Die Seite springt nicht mehr, wenn neue Kurse geladen werden.',
        'Behoben: Fenster, Menüs und Hinweise blenden beim Schließen sauber aus, statt sofort zu verschwinden oder kurz leer zu sein.',
        'Aktien, ETFs und Krypto haben jetzt überall dieselbe Farbe, auch wenn sich ihr Anteil ändert.',
        'Behoben: Der Verlauf zeigt bei gespeicherten Depotständen den richtigen Tag. Das Kursband läuft auch auf sehr breiten Bildschirmen ohne Lücke.',
        'Breite Tabellen sind auf dem Handy bis zur letzten Spalte lesbar. Beim Import bleibt „Import bestätigen“ immer sichtbar.',
      ],
      en: [
        'Fixed: on phones, amounts are no longer cut off or broken across lines, for example in the journal, the simulation and the positions.',
        'Fixed: the page no longer jumps when new prices are loaded.',
        'Fixed: dialogs, menus and messages fade out cleanly when closed instead of vanishing at once or going blank for a moment.',
        'Stocks, ETFs and crypto now have the same colour everywhere, even when their share changes.',
        'Fixed: the history shows the right day for saved portfolio values. The ticker runs without a gap on very wide screens.',
        'Wide tables can be read up to the last column on phones. "Confirm import" always stays visible while importing.',
      ],
      zh: [
        '修复：在手机上，金额不再被截断或换行，例如在日志、模拟和持仓中。',
        '修复：加载新行情时页面不再跳动。',
        '修复：关闭窗口、菜单和提示时会平滑淡出，不再突然消失或短暂变空。',
        '股票、ETF 和加密货币现在在所有页面使用相同的颜色，占比变化时也不变。',
        '修复：历史图表对已保存的组合价值显示正确的日期。行情带在超宽屏幕上不再出现空隙。',
        '手机上的宽表格可以完整看到最后一列。导入时“确认导入”按钮始终可见。',
      ],
    },
  },
  {
    version: 'v133',
    date: '2026-12-22',
    changes: {
      de: [
        'Behoben: Aktien in Schweizer Franken, dänischen oder schwedischen Kronen und weiteren Währungen (zum Beispiel Nestlé oder Novo Nordisk) bekommen jetzt aktuelle Kurse in Euro.',
        'Behoben: CSV-Dateien aus Excel und älterer Banksoftware mit Umlauten werden erkannt. Fehlt eine Kursspalte, rechnet Celex den Kurs aus Wert und Anzahl aus.',
        'Behoben: Für den iShares STOXX Europe 600 und einen Amundi-ETF konnte ein falscher Kurs geladen werden.',
        'Behoben: Enter und Kurztasten lösen in offenen Fenstern und auf Schaltflächen nichts anderes mehr aus. Zahlenfelder lassen sich leeren, in der Rebalancing-Vorschau gehen auch Verkäufe.',
        'Kleine Mengen wie 0,0042 Bitcoin werden nicht mehr als 0,00 angezeigt, auch nicht im CSV-Export. Bitcoin heißt jetzt Krypto statt Aktie, und Branchen sind übersetzt und genauer zugeordnet.',
        'Behoben: Nachrichten in der Suche öffnen sich wieder, die Börsenzeiten stimmen auch im Winter und an Feiertagen, und Adressen mit Schrägstrich am Ende zeigen die richtige Seite.',
      ],
      en: [
        'Fixed: shares quoted in Swiss francs, Danish or Swedish kroner and other currencies (Nestlé or Novo Nordisk, for example) now get current prices in euros.',
        'Fixed: CSV files with umlauts from Excel and older banking software are recognised. If there is no price column, Celex works out the price from value and quantity.',
        'Fixed: the iShares STOXX Europe 600 and one Amundi ETF could load a wrong price.',
        'Fixed: Enter and shortcut keys no longer trigger something else in open dialogs or on buttons. Number fields can be emptied, and the rebalancing preview accepts sales.',
        'Small quantities such as 0.0042 Bitcoin no longer show as 0.00, in the CSV export either. Bitcoin is now tagged Crypto instead of Stock, and sectors are translated and assigned more precisely.',
        'Fixed: news in the search opens again, market hours are right in winter and on holidays too, and addresses ending in a slash show the right page.',
      ],
      zh: [
        '修复：以瑞士法郎、丹麦或瑞典克朗等货币报价的股票（例如雀巢、诺和诺德）现在可显示欧元实时价格。',
        '修复：可识别来自 Excel 和旧版银行软件、含变音字母的 CSV 文件。缺少价格列时，Celex 会根据市值和数量计算价格。',
        '修复：iShares STOXX Europe 600 和一只 Amundi ETF 可能加载错误的价格。',
        '修复：在打开的窗口中或按钮上按 Enter 和快捷键不再触发其他操作。数字输入框可以清空，再平衡预览也支持卖出。',
        '0.0042 比特币等小数量不再显示为 0.00，CSV 导出也是如此。比特币现在标记为加密货币而非股票，行业名称已翻译且分类更准确。',
        '修复：搜索中的新闻可再次打开，冬季和节假日的交易时间显示正确，以斜杠结尾的网址会显示正确页面。',
      ],
    },
  },
  {
    version: 'v132',
    date: '2026-12-21',
    changes: {
      de: [
        'Neu: Alle sieben Import-Anleitungen gibt es jetzt auch auf Englisch, mit eigener englischer CSV-Vorlage. Auf jeder Anleitung kannst du zwischen Deutsch und Englisch wechseln.',
        'Behoben: Wer offline war, nachdem er eine Broker-Anleitung geöffnet hatte, sah statt der App die Anleitung.',
      ],
      en: [
        'New: all seven import guides are now available in English, with an English CSV template. Every guide lets you switch between English and German.',
        'Fixed: going offline after opening a broker guide showed that guide instead of the app.',
      ],
      zh: [
        '新增：全部七篇导入指南现已提供英文版，并附英文 CSV 模板。每篇指南都可在英语和德语之间切换。',
        '修复：打开券商指南后离线时，会显示该指南而不是应用。',
      ],
    },
  },
  {
    version: 'v131',
    date: '2026-12-21',
    changes: {
      de: [
        'Startseite aufgeräumt: Neben der Überschrift stehen jetzt nur noch Depotwert und Verlauf aus der Demo, größer und besser lesbar.',
        'Die 3D-Säulen und die Scroll-Animation am Anfang sind weg. Die Seite lädt weniger Daten und scrollt sofort weiter.',
      ],
      en: [
        'Tidier start page: next to the headline you now see only the portfolio value and history from the demo, larger and easier to read.',
        'The 3D pillars and the scroll animation at the top are gone. The page loads less data and scrolls on right away.',
      ],
      zh: [
        '首页更简洁：标题旁现在只显示演示中的组合市值和走势，更大、更易读。',
        '移除了顶部的 3D 柱体和滚动动画。页面加载的数据更少，可直接向下滚动。',
      ],
    },
  },
  {
    version: 'v130',
    date: '2026-12-19',
    changes: {
      de: [
        'Neu: Englische Startseite unter /en. Im Footer kannst du zwischen Deutsch und Englisch wechseln.',
        'Neu: „Als Bild teilen“ zeigt die Aufteilung deines Depots nur in Prozent, ohne Beträge. Das Bild entsteht lokal in deinem Browser.',
        'Neue Import-Anleitungen für Smartbroker+ und Consorsbank. Die README auf GitHub ist überarbeitet.',
      ],
      en: [
        'New: an English start page at /en. Switch between German and English in the footer.',
        'New: "Share as image" shows your portfolio split in percent only, without amounts. The image is made locally in your browser.',
        'New import guides for Smartbroker+ and Consorsbank. The README on GitHub has been reworked.',
      ],
      zh: [
        '新增：/en 英文首页。可在页脚切换德语和英语。',
        '新增：“分享为图片”仅以百分比显示你的持仓分布，不含金额。图片在你的浏览器中本地生成。',
        '新增 Smartbroker+ 和 Consorsbank 的导入指南。GitHub 上的 README 已更新。',
      ],
    },
  },
  {
    version: 'v129',
    date: '2026-12-18',
    changes: {
      de: [
        'Startseite: Neben der Überschrift steht jetzt ein echter Screenshot von Celex mit Beispieldaten. Die Balken-Skulptur tritt zurück und kommt beim Scrollen nach vorn.',
        'Startseite: Seitenleiste, Kopf- und Statuszeile treten zurück, damit die Seite wie eine Startseite wirkt. Alle Links und Tabs funktionieren wie bisher.',
        'Startseite: Unter den Buttons steht „Open Source“ mit Link zum Code auf GitHub und der Hinweis, dass deine Daten im Browser bleiben.',
        'Der Hinweis zur Nutzungsstatistik ist kleiner und ruhiger. Text, Auswahl und Wirkung bleiben gleich.',
      ],
      en: [
        'Start page: a real screenshot of Celex with sample data now sits next to the headline. The bar sculpture steps back and comes forward as you scroll.',
        'Start page: the sidebar, header and status bar step back, so the page reads as a start page. All links and tabs work as before.',
        'Start page: below the buttons, "Open source" links to the code on GitHub, next to a note that your data stays in your browser.',
        'The usage statistics notice is smaller and calmer. Its text, choices and effect are unchanged.',
      ],
      zh: [
        '首页：标题旁新增一张使用示例数据的 Celex 真实截图。柱状雕塑退居背景，滚动时再移到前方。',
        '首页：侧边栏、顶栏和状态栏变得更低调，让页面更像首页。所有链接和标签页照常可用。',
        '首页：按钮下方新增“开源”链接，指向 GitHub 上的代码，并说明你的数据保存在浏览器中。',
        '使用统计提示更小、更安静。文字、选项和效果均未改变。',
      ],
    },
  },
  {
    version: 'v128',
    date: '2026-12-18',
    changes: {
      de: [
        'Startseite: Die Abschnitte blenden beim Scrollen ruhig ein. Bei „Bewegung reduzieren“ oder in älteren Browsern bleibt alles sofort sichtbar.',
      ],
      en: [
        'Start page: sections fade in calmly as you scroll. With "reduce motion" or in older browsers, everything stays visible right away.',
      ],
      zh: [
        '首页：滚动时各板块平缓淡入。开启“减少动态效果”或使用旧版浏览器时，内容始终直接显示。',
      ],
    },
  },
  {
    version: 'v127',
    date: '2026-12-17',
    changes: {
      de: [
        'Mobile Vorschau: Alle fünf Bereiche sind ohne Seitenwischen sichtbar. Das ausgewählte Beispiel erscheint direkt unter der Auswahl.',
        'Brokersuche: direkter Tastaturfokus, Suche nach chinesischen Brokernamen und CSV-Vorlage oder manuelle Eingabe, wenn nichts gefunden wird.',
      ],
      en: [
        'Mobile preview: all five areas are visible without sideways scrolling. The chosen example appears right below the controls.',
        'Broker search: keyboard focus goes to the search field, Chinese broker names are supported, and no results offer a CSV template or manual entry.',
      ],
      zh: [
        '移动端预览：无须横向滑动即可查看五个板块；所选示例直接显示在选项下方。',
        '券商搜索：打开后聚焦搜索框，支持中文券商名称；没有结果时可下载 CSV 模板或手动录入。',
      ],
    },
  },
  {
    version: 'v126',
    date: '2026-12-17',
    changes: {
      de: [
        'Startseite: Zwei klare Wege, „Demo ansehen“ und „Eigenes Depot einrichten“, auch auf kleinen Handys ohne Scrollen erreichbar; die Grafik liegt nicht mehr hinter dem Text',
        'Import: Broker suchen, Datei laden oder manuell eingeben an einem Ort; pro Broker steht, welche Datei Celex lesen kann, und die Vorschau zeigt vor dem Bestätigen, was erkannt und was ersetzt wird',
        'Demo und Übersicht: Depotwert, Veränderung und Verlauf stehen vorn, Wiederholungen sind weg; in der Demo steht, warum Vergleiche nicht wählbar sind',
        'Stabilität: Nach „Demo beenden“ stürzt die Startseite nicht mehr ab; ohne WebGL bleibt alles bedienbar',
        'Fußzeile ruhiger, Hinweis zur Nutzungsstatistik verdeckt keine Bedienelemente mehr, neue Kontakt-E-Mail im Impressum',
      ],
      en: [
        'Start page: two clear paths, “View demo” and “Set up your portfolio”, reachable without scrolling even on small phones; the drawing no longer sits behind the text',
        'Import: find your broker, load a file or enter positions by hand in one place; each broker shows which file Celex can read, and the preview shows what was recognised and what will be replaced before you confirm',
        'Demo and overview: portfolio value, change and history come first, without repeats; the demo explains why comparisons cannot be selected',
        'Stability: the start page no longer crashes after “Exit Demo”; everything stays usable without WebGL',
        'Calmer footer, the usage statistics notice no longer covers controls, new contact email in the imprint',
      ],
      zh: [
        '首页：两个清晰入口，“查看演示”和“设置您的投资组合”，小屏手机上无需滚动即可看到；图形不再位于文字后面',
        '导入：在同一处查找券商、上传文件或手动输入；每家券商都标明 Celex 可读取的文件，确认前的预览会显示识别了哪些内容、将替换哪些数据',
        '演示和概览：组合价值、变化和走势优先显示，去掉重复信息；演示中说明为何无法选择对比基准',
        '稳定性：点击“退出演示”后首页不再崩溃；没有 WebGL 时也可完整使用',
        '页脚更简洁，使用统计提示不再遮挡操作按钮，法律声明中更新联系邮箱',
      ],
    },
  },
  {
    version: 'v125',
    date: '2026-12-16',
    changes: {
      de: [
        'Startseite: Neue Szene zeigt beim Scrollen, wie aus dem CSV-Export deines Brokers die Celex-Übersicht wird (echter Screenshot mit Beispieldaten, Szene KI-generiert und so gekennzeichnet)',
        'Startseite: Neue Reihenfolge (Ansehen, Grundprinzipien, Loslegen, Fragen) und drei kurze Importschritte direkt neben dem Dateifeld',
        'Bei reduzierter Bewegung bleibt die Szene ein ruhiges Standbild',
      ],
      en: [
        'Start page: a new scene shows, as you scroll, how your broker\'s CSV export becomes the Celex overview (real screenshot with sample data; the scene is AI-generated and labelled as such)',
        'Start page: new order (see it, principles, get started, questions) and three short import steps right next to the file field',
        'With reduced motion the scene stays a calm still image',
      ],
      zh: [
        '首页：新场景在滚动时展示券商的 CSV 导出如何变成 Celex 概览（真实截图配示例数据；场景为 AI 生成并已标注）',
        '首页：新的顺序（查看、核心原则、开始使用、常见问题），文件框旁新增三个简短导入步骤',
        '开启“减少动态效果”时，场景保持为静态图片',
      ],
    },
  },
  {
    version: 'v124',
    date: '2026-12-15',
    changes: {
      de: [
        'Simulation: Die Schieberegler sind jetzt native Bedienelemente des Browsers, mit Pfeiltasten und Screenreadern wie gewohnt bedienbar; eine Fremdbibliothek weniger',
        'Server aufgeräumt: Ein internes Entwicklerwerkzeug ist entfernt, das Container-Image enthält 74 Pakete weniger',
      ],
      en: [
        'Simulation: the sliders are now the browser\'s native controls and work with arrow keys and screen readers as usual; one third-party library fewer',
        'Server cleanup: an internal developer tool was removed, so the container image carries 74 fewer packages',
      ],
      zh: [
        '模拟：滑块现为浏览器原生控件，可照常使用方向键和屏幕阅读器操作；少用一个第三方库',
        '服务器整理：移除了一个内部开发工具，容器镜像减少 74 个软件包',
      ],
    },
  },
  {
    version: 'v123',
    date: '2026-12-12',
    changes: {
      de: [
        'Die Startseite lädt etwas schneller: Die Zahlenschrift ist auf die verwendete Breite reduziert (38 → 23 kB)',
        'Fehlermeldungen in der Diagnose (Sentry) tragen jetzt immer die laufende Version, damit sie dem richtigen Stand zugeordnet werden',
        'Impressum: Haftungshinweis verweist auf den Digital Services Act (Art. 8) statt auf weggefallene Paragrafen',
      ],
      en: [
        'The start page loads a little faster: the figure font is reduced to the width in use (38 → 23 kB)',
        'Error reports in diagnostics (Sentry) now always carry the running version, so they are filed under the right release',
        'Legal notice: the liability note cites the Digital Services Act (Art. 8) instead of repealed sections',
      ],
      zh: [
        '首页加载略快：数字字体已精简为实际使用的宽度（38 → 23 kB）',
        '错误诊断（Sentry）中的报告现始终标注当前运行的版本，便于归入正确的版本',
        '法律声明：责任说明改为引用《数字服务法》第 8 条，不再引用已失效的条款',
      ],
    },
  },
  {
    version: 'v122',
    date: '2026-12-12',
    changes: {
      de: [
        'Die Startseite scrollt mit Maus und Trackpad weicher, die 3D-Skulptur folgt dadurch ruhiger; auf Handy und Tablet bleibt das gewohnte Scrollen des Geräts',
        'Bei „Bewegung reduzieren“ und in den Arbeitsbereichen bleibt das normale Scrollen; Sprünge zum Import und nach oben landen zuverlässig am Ziel',
      ],
      en: [
        'The start page scrolls more smoothly with a mouse or trackpad, so the 3D sculpture follows more calmly; phones and tablets keep their usual scrolling',
        'With "Reduce motion" and in the working screens scrolling stays native; jumps to the import step and back to the top land reliably on target',
      ],
      zh: [
        '首页使用鼠标或触控板滚动更顺滑，3D 雕塑随之更平稳；手机和平板保持设备原有的滚动方式',
        '开启“减少动态效果”时以及在工作区内保持原生滚动；跳转到导入步骤和返回顶部可准确到达目标位置',
      ],
    },
  },
  {
    version: 'v121',
    date: '2026-12-11',
    changes: {
      de: [
        'Datenschutzerklärung ergänzt: Sitz der Anbieter Umami und Sentry, Auftragsverarbeitung, Grundlage für Übermittlungen in die USA und Speicherdauer',
        'Fehlerdiagnose (Sentry) nennt jetzt das berechtigte Interesse als Rechtsgrundlage und das Widerspruchsrecht',
      ],
      en: [
        'Privacy policy extended: where Umami and Sentry are based, data processing agreements, the basis for transfers to the USA and how long data is kept',
        'Error diagnostics (Sentry) now name legitimate interest as the legal basis and the right to object',
      ],
      zh: [
        '隐私政策已补充：Umami 和 Sentry 的所在地、数据处理协议、向美国传输数据的依据及存储期限',
        '错误诊断（Sentry）现注明合法利益为法律依据及异议权',
      ],
    },
  },
  {
    version: 'v120',
    date: '2026-12-11',
    changes: {
      de: [
        'Die Nutzungsstatistik (Umami) läuft nur noch mit Zustimmung: Beim ersten Besuch fragt ein kleines Feld unten, „Ablehnen“ und „Zulassen“ sind gleichwertig; bis dahin wird nichts gezählt',
        'Wer die Statistik früher abgeschaltet hat, wird nicht erneut gefragt; Zustimmung und Widerruf jederzeit unter Einstellungen → Nutzungsstatistik',
        'Datenschutzerklärung nennt die Einwilligung nach § 25 TDDDG als Rechtsgrundlage',
      ],
      en: [
        'Usage statistics (Umami) now run only with consent: on the first visit a small panel at the bottom asks, with "Decline" and "Allow" given equal weight; nothing is counted before that',
        'Anyone who switched statistics off before is not asked again; give or withdraw consent any time under Settings → Usage statistics',
        'The privacy policy names consent under Section 25 TDDDG as the legal basis',
      ],
      zh: [
        '使用统计（Umami）现在仅在同意后运行：首次访问时底部的小窗口会询问，“拒绝”与“允许”同等显示；在此之前不进行任何统计',
        '此前已关闭统计的用户不会再次被询问；可随时在 设置 → 使用统计 中同意或撤回',
        '隐私政策将 TDDDG 第 25 条规定的同意列为法律依据',
      ],
    },
  },
  {
    version: 'v119',
    date: '2026-12-06',
    changes: {
      de: [
        'Startseite zeigt Überschrift, Text und Buttons sofort, noch bevor die App geladen ist; die App übernimmt an exakt derselben Stelle',
        'Es wird nur noch die eingestellte Sprache geladen statt aller drei (rund 50 KB weniger beim ersten Aufruf); ein Sprachwechsel lädt die neue kurz nach',
        'Styles der Bereiche Allokation, Dividenden, Simulation, News und Tastenkürzel kommen erst mit dem jeweiligen Bereich',
        'Offline-Modus: schon beim ersten Besuch geladene Dateien landen im Zwischenspeicher, der nächste Aufruf startet auch ohne Netz; geänderte Startdateien werden nicht mehr veraltet aus dem Speicher geliefert',
      ],
      en: [
        'The start page shows its headline, text and buttons right away, before the app has loaded; the app takes over in exactly the same place',
        'Only the selected language is loaded instead of all three (about 50 KB less on the first visit); switching language loads the new one a moment later',
        'Styles for Allocation, Dividends, Simulation, News and Shortcuts arrive with their section',
        'Offline mode: files loaded on the first visit are cached, so the next visit also starts without a network; changed start files are no longer served stale from the cache',
      ],
      zh: [
        '首页在应用加载完成前即显示标题、说明和按钮，应用随后在完全相同的位置接管',
        '只加载所选语言，而不是全部三种（首次访问约少 50 KB）；切换语言时稍后加载新语言',
        '配置、股息、模拟、资讯和快捷键的样式随各自页面加载',
        '离线模式：首次访问时加载的文件即被缓存，下次访问即使没有网络也能启动；更改过的启动文件不再从缓存中以旧版本提供',
      ],
    },
  },
  {
    version: 'v118',
    date: '2026-12-06',
    changes: {
      de: [
        'Startseite lädt schneller: das erste Paket ist fast 40 % kleiner (Changelog, Animationsbibliothek, Importprüfung und PDF-Leser werden erst bei Bedarf geladen)',
        'Kurs-Rückrechnung im Verlauf nutzt deine erfassten Käufe und Verkäufe: die Stückzahl folgt ihnen Tag für Tag, verkaufte Positionen zählen, solange du sie hattest',
        'Fällt die Kursquelle aus, bleiben die letzten Kurse stehen, sind als nicht geprüft markiert, und die Statusleiste nennt ihren Stand',
        'Kursverläufe werden zehn Minuten zwischengespeichert statt bei jeder Aktualisierung neu geladen',
        'IBKR-Kontoauszug: Namen mit Komma (z. B. „BERKSHIRE HATHAWAY INC, CL B“) verschieben die Spalten nicht mehr',
      ],
      en: [
        'Start page loads faster: the first bundle is almost 40 % smaller (changelog, animation library, import review and PDF reader load when needed)',
        'The price reconstruction in History uses your recorded buys and sells: quantities follow them day by day, sold positions count while you held them',
        'If the quote source fails, the last prices stay on screen, are marked as not checked, and the status bar says how old they are',
        'Price histories are cached for ten minutes instead of being fetched again on every refresh',
        'IBKR activity statement: names with a comma (e.g. "BERKSHIRE HATHAWAY INC, CL B") no longer shift the columns',
      ],
      zh: [
        '首页加载更快：首个代码包缩小近 40%（更新日志、动画库、导入检查和 PDF 读取按需加载）',
        '历史中的价格回算使用你记录的买入和卖出：数量逐日跟随，已卖出的持仓在持有期间计入',
        '行情来源失效时，最近的价格继续显示并标记为未核实，状态栏会说明其时间',
        '价格走势缓存十分钟，不再在每次刷新时重新获取',
        'IBKR 账户报表：含逗号的名称（如“BERKSHIRE HATHAWAY INC, CL B”）不再使列错位',
      ],
    },
  },
  {
    version: 'v117',
    date: '2026-12-06',
    changes: {
      de: [
        'CSV-Import erkennt das Zahlenformat der Datei: „1.234“ in einer deutschen und „1,234“ in einer englischen Datei werden als 1234 gelesen, nicht als 1,234. Ist es nicht eindeutig, sagt die Importprüfung, wie gelesen wurde',
        'Erwartete Jahresdividende ohne Sonderdividenden: eine einmalige, weit höhere Ausschüttung wird nicht mehr als wiederkehrend angenommen',
        'Verlaufschart rechnet jeden Tag mit dem Wechselkurs dieses Tages statt mit dem heutigen; Werte in Franken, Yen und anderen Währungen werden umgerechnet statt als Euro gezählt',
        'Startseite auf kleinen Handys (z. B. 320 × 568): die Säulen bekommen mehr Platz',
      ],
      en: [
        'CSV import detects the file\'s number format: "1.234" in a German file and "1,234" in an English one are read as 1234, not 1.234. When it cannot tell, the import review says how it read them',
        'Expected annual dividend leaves out special dividends: a one-off, much larger payout is no longer assumed to recur',
        "History chart converts each day at that day's exchange rate instead of today's; holdings in francs, yen and other currencies are converted instead of counted as euros",
        'Start page on small phones (e.g. 320 × 568): the pillars get more room',
      ],
      zh: [
        'CSV 导入会识别文件的数字格式：德文文件中的“1.234”和英文文件中的“1,234”都读作 1234，而非 1.234。无法确定时，导入检查会说明读取方式',
        '预期年度股息不再包含特别股息：一次性的大额派息不再被视为会重复发生',
        '历史图表按当日汇率而非今日汇率换算每一天；以瑞郎、日元等其他货币计价的持仓会被换算，而不再按欧元计算',
        '小屏手机（如 320 × 568）上的首页：柱体获得更多空间',
      ],
    },
  },
  {
    version: 'v116',
    date: '2026-12-05',
    changes: {
      de: [
        'Tagesänderung korrigiert: Sie wird jetzt am Vortageswert gemessen. Bisher war sie leicht zu hoch, an einem Tag mit +10 % um ein Zehntel',
        'Dividenden in Euro: Ausschüttungen von US- und britischen Werten wurden in Dollar bzw. Pence als Euro angezeigt (bei Pence um das Hundertfache zu hoch); jetzt umgerechnet. Werte in anderen Währungen erscheinen nicht mehr mit falscher Zahl',
        'Jahresdividende und Zahlungsrhythmus folgen dem Abstand der Zahlungen; fünf Quartalszahlungen in einem Jahr ergaben vorher 25 % zu viel',
      ],
      en: [
        "Day change corrected: it is now measured against yesterday's value. Before it was slightly too high, by a tenth on a +10 % day",
        'Dividends in euros: payouts of US and UK holdings were shown in dollars or pence as euros (a hundredfold too high for pence); they are now converted. Holdings in other currencies no longer show a wrong figure',
        'Annual dividend and payment rhythm follow the gap between payments; five quarterly payments within one year used to add 25 % too much',
      ],
      zh: [
        '修正当日变动：现以前一日价值为基准计算。此前略为偏高，单日上涨 10 % 时高出十分之一',
        '股息以欧元显示：美国和英国持仓的派息此前以美元或便士直接显示为欧元（便士时高出百倍）；现已换算。其他货币的持仓不再显示错误数值',
        '年度股息和派息频率依据付款间隔确定；此前一年内五次季度派息会多算 25 %',
      ],
    },
  },
  {
    version: 'v115',
    date: '2026-12-05',
    changes: {
      de: [
        'Startseite auf Handys: Die Skulptur passt sich in den freien Platz zwischen Text und Depotleiste ein und liegt nicht mehr hinter den Buttons, auch auf kleinen Geräten (360 px, iPhone SE)',
        'Bei reduzierter Bewegung überlagert die Legende nicht mehr die Überschrift; sie steht jetzt unter den Buttons',
        'Startseite auf Handys kompakter: kürzere Kopfzeile, die Positionskarte belegt keine leere Zeile mehr',
        'Positionen mobil: Zugeklappte Karten lassen sich nicht mehr versehentlich per Tab-Taste bedienen; Bildschirmleser lesen nur die geöffneten Details',
      ],
      en: [
        'Start page on phones: the sculpture fits into the free space between the text and the portfolio strip and no longer sits behind the buttons, also on small devices (360 px, iPhone SE)',
        'With reduced motion the legend no longer covers the headline; it now sits below the buttons',
        'Start page on phones more compact: shorter header row, the position card no longer holds an empty row',
        'Positions on mobile: collapsed cards can no longer be reached by the Tab key; screen readers only read opened details',
      ],
      zh: [
        '手机首页：雕塑会适配文字与持仓条之间的空白区域，不再位于按钮后面，小屏设备（360 px、iPhone SE）亦然',
        '减少动态效果时，图例不再遮挡标题，现位于按钮下方',
        '手机首页更紧凑：页眉行更短，持仓卡片不再占用空行',
        '移动端持仓：折叠的卡片无法再通过 Tab 键误操作；读屏软件只朗读已展开的详情',
      ],
    },
  },
  {
    version: 'v114',
    date: '2026-12-05',
    changes: {
      de: [
        'Startseite: Die gezeichnete Fassung der Skulptur nutzt jetzt dieselbe Kamera wie die 3D-Ansicht und folgt dem Scrollen genauso; beim Wechsel zu 3D ändert sich nur noch das Licht. Auf starken Geräten lädt 3D direkt nach dem Seitenaufbau',
        'Scrollen auf der Startseite zuverlässiger: richtige Strecke auch auf kleinen Handys, kein Hin- und Herspringen der Texte an Phasengrenzen, mehr Platz für den letzten Schritt',
        'Allokation: Balken, deren Rang sich ändert, gleiten an ihren neuen Platz; Donut-Segmente wachsen oder schrumpfen bei neuen Werten, statt zu springen',
        'Rein dekorative Bewegungen entfernt: Karten auf der Startseite und Footer-Bereiche erscheinen sofort; die Linien hinter dem Footer-Schriftzug zeichnen sich einmal und stehen dann still',
        'Der Kurs-Punkt im Footer zeigt den echten Status: grün pulsierend nur bei aktuellen Kursen, blau beim Laden, rot bei Fehler, grau wenn veraltet',
      ],
      en: [
        'Start page: the drawn version of the sculpture now uses the same camera as the 3D view and follows the scroll the same way; switching to 3D only changes the light. On strong devices 3D loads right after the page',
        'More reliable scrolling on the start page: correct distance on small phones too, no captions flipping at step boundaries, more room for the last step',
        'Allocation: bars that change rank glide to their new place; donut segments grow or shrink with new values instead of jumping',
        'Purely decorative motion removed: start-page cards and footer sections appear at once; the lines behind the footer wordmark draw once and then stand still',
        'The quote dot in the footer shows the real status: pulsing green only with current prices, blue while loading, red on error, grey when stale',
      ],
      zh: [
        '首页：雕塑的绘制版本现在与 3D 视图使用同一台相机，并以相同方式随滚动变化；切换到 3D 时只改变光照。在性能强的设备上，页面加载后立即载入 3D',
        '首页滚动更可靠：小屏手机上的滚动距离也正确，步骤边界处文字不再来回跳动，最后一步留出更多空间',
        '配置：排名变化的条形会平滑移到新位置；数值变化时环形图分段平滑增减，而不是跳变',
        '移除纯装饰性动画：首页卡片和页脚区块立即显示；页脚字标后的线条只绘制一次，随后静止',
        '页脚的行情圆点显示真实状态：仅在行情最新时绿色脉动，加载时蓝色，出错时红色，过期时灰色',
      ],
    },
  },
  {
    version: 'v113',
    date: '2026-12-05',
    changes: {
      de: [
        'Startseite: Die Säulen stehen zuerst als Rangliste nach Größe und ordnen sich beim Scrollen in Reihen nach Anlageklasse – die Bewegung zeigt jetzt etwas',
        'Engerer Bildwinkel: hintere Säulen wirken nicht mehr kleiner, als sie sind',
        'Der Wechsel von der gezeichneten Fassung zur 3D-Ansicht passiert erst, wenn das Scrollen ruht, und genau in der aktuellen Ansicht; die gezeichnete Fassung folgt den Schritten ebenfalls',
        'Kürzerer Scrollweg durch die Einführung',
      ],
      en: [
        'Start page: the pillars first stand as a ranking by size and regroup into rows by asset class as you scroll – the motion now shows something',
        'Narrower field of view: pillars at the back no longer look smaller than they are',
        'The switch from the drawn version to the 3D view happens only once scrolling rests, and exactly at the current view; the drawn version follows the steps as well',
        'Shorter scroll through the introduction',
      ],
      zh: [
        '首页：柱子先按规模排成一列，滚动时再按资产类别分排——动画如今传达信息',
        '更窄的视角：后排柱子不再显得比实际更小',
        '从绘制版本切换到 3D 视图仅在滚动停止后进行，并精确停在当前视图；绘制版本同样跟随各步骤',
        '缩短介绍部分的滚动距离',
      ],
    },
  },
  {
    version: 'v112',
    date: '2026-12-04',
    changes: {
      de: [
        'Neue Startseite: das Beispieldepot als 3D-Skulptur. Jede Säule ist eine Position, ihre Höhe der Wert, der helle Teil der Gewinn und ein roter Umriss der Verlust; per Maus, Touch oder Pfeiltasten auswählbar',
        'Beim Scrollen wechselt die Ansicht in vier kurzen Schritten: Überblick, Perspektive, Detail und Übergang zum eigenen Depot',
        'Ohne WebGL, im Datensparmodus oder mit reduzierter Bewegung erscheint eine gezeichnete, genauso bedienbare Fassung; auf Handys lädt die 3D-Ansicht erst bei der ersten Berührung',
        'Neuer Abschnitt „Was du in Celex siehst“: echte Bausteine der App mit Beispieldaten; ein gewählter Bereich wird hervorgehoben und öffnet die passende Demo-Seite',
        'Die alte Vorschau mit illustrativem Kursverlauf ist entfernt: alle Zahlen auf der Startseite stammen jetzt aus dem Beispieldepot',
        'Barrierefreiheit: Die Ablagefläche für Importdateien nennt ihren vollständigen sichtbaren Text',
      ],
      en: [
        'New start page: the sample portfolio as a 3D sculpture. Each pillar is a holding, its height the value, the light part the gain and a red outline the loss; select one with mouse, touch or arrow keys',
        'Scrolling moves the view through four short steps: overview, perspective, detail and the hand-over to your own portfolio',
        'Without WebGL, with Save-Data or reduced motion a drawn version appears that works the same way; on phones the 3D view loads only on the first touch',
        'New section “What you see in Celex”: real building blocks of the app with sample data; the chosen area lights up and opens the matching demo screen',
        'The old preview with an illustrative price chart is gone: every figure on the start page now comes from the sample portfolio',
        'Accessibility: the drop area for import files now announces its full visible text',
      ],
      zh: [
        '全新首页：示例组合以 3D 雕塑呈现。每根柱子代表一个持仓，高度为价值，浅色部分为收益，红色轮廓为亏损；可用鼠标、触控或方向键选择',
        '滚动时视图分四个简短步骤切换：概览、视角、细节，以及过渡到你自己的组合',
        '在没有 WebGL、开启省流量模式或减少动态效果时，显示同样可操作的绘制版本；在手机上，3D 视图仅在首次触摸时加载',
        '新增“你在 Celex 中看到的内容”板块：使用示例数据的应用真实组件；所选区域会高亮并打开对应的演示页面',
        '移除了带有示意走势图的旧预览：首页上的所有数字现在都来自示例组合',
        '无障碍：导入文件的拖放区域现在会读出其完整的可见文字',
      ],
    },
  },
  {
    version: 'v111',
    date: '2026-12-02',
    changes: {
      de: [
        'Barrierefreiheit: mobile Navigation, aufklappbare Positionskarten, scrollbare Tabellen und leere Tabellenköpfe sind jetzt für Tastatur und Screenreader korrekt bedienbar; Seitenbereiche (Landmarks) sauber benannt',
        'Sehr schmale Handys (320 px): lange Schaltflächen laufen nicht mehr über den Bildschirm hinaus',
        'Die Adressleiste im Browser bleibt auch bei hellem System-Design dunkel',
        'Unbekannte Adressen liefern jetzt den Status 404 (die App öffnet weiterhin die Startseite)',
        'Zahlen folgen der Oberflächensprache: Deutsch bleibt bei 28.193,00 € und +32,42 %, Englisch und Chinesisch zeigen jetzt €28,193.00 und +32.42%',
        'US-Dollar-Beträge sind mit ≈ gekennzeichnet, bis ein aktueller EUR/USD-Kurs geladen ist',
        'Abhängigkeiten: zwei neue Sicherheitshinweise behoben (cross-spawn, glob)',
      ],
      en: [
        'Accessibility: the mobile navigation, expandable position cards, scrollable tables and empty table headers now work correctly with keyboard and screen readers; page regions (landmarks) are named properly',
        'Very narrow phones (320 px): long buttons no longer run off the screen',
        'The browser address bar stays dark even when the system theme is light',
        'Unknown addresses now return status 404 (the app still opens the start page)',
        'Numbers follow the interface language: German keeps 28.193,00 € and +32,42 %, English and Chinese now show €28,193.00 and +32.42%',
        'US dollar amounts are marked ≈ until a live EUR/USD rate has been loaded',
        'Dependencies: fixed two new security advisories (cross-spawn, glob)',
      ],
      zh: [
        '无障碍：移动导航、可展开的持仓卡片、可滚动表格和空表头现在可用键盘和读屏软件正确操作；页面区域（landmark）已正确命名',
        '超窄手机（320 px）：过长的按钮不再超出屏幕',
        '即使系统为浅色主题，浏览器地址栏也保持深色',
        '未知地址现在返回 404 状态（应用仍会打开首页）',
        '数字格式跟随界面语言：德语保持 28.193,00 € 和 +32,42 %，英语和中文现在显示 €28,193.00 和 +32.42%',
        '在加载到实时欧元/美元汇率之前，美元金额标记为 ≈',
        '依赖项：修复了两个新的安全公告（cross-spawn、glob）',
      ],
    },
  },
  {
    version: 'v110',
    date: '2026-11-14',
    changes: {
      de: ['Impressum: Hinweis auf die abgeschaltete EU-Streitbeilegungsplattform entfernt; Lizenztext der Schrift Instrument Serif (OFL) wird jetzt mit ausgeliefert'],
      en: ['Imprint: removed the reference to the discontinued EU online dispute resolution platform; the license text of the Instrument Serif font (OFL) is now shipped with the site'],
      zh: ['法律声明：移除对已停用的欧盟在线争议解决平台的提及；现随站点提供 Instrument Serif 字体（OFL）的许可文本'],
    },
  },
  {
    version: 'v109',
    date: '2026-11-14',
    changes: {
      de: ['Import-Schritt aufgeräumt: Nach „Eigenes Depot importieren“ stehen nur noch „Datei importieren“ und „Positionen manuell eintragen“ zur Wahl, direkt darunter die unterstützten Dateiformate mit Link zur Anleitung'],
      en: ['Tidier import step: after "Import your own portfolio" only "Import file" and "Enter positions manually" remain, with the supported file formats and a link to the guide right below'],
      zh: ['导入步骤更清晰：点击“导入自己的组合”后仅保留“导入文件”和“手动录入持仓”，下方直接显示支持的文件格式及指南链接'],
    },
  },
  {
    version: 'v108',
    date: '2026-11-12',
    changes: {
      de: ['Datenschutzhinweise zur technischen Fehlerdiagnose mit Sentry ergänzt.'],
      en: ['Added privacy information about technical error diagnostics with Sentry.'],
      zh: ['补充了使用 Sentry 进行技术错误诊断的隐私说明。'],
    },
  },
  {
    version: 'v107',
    date: '2026-11-11',
    changes: {
      de: ['Behoben: Beim Öffnen einer Demo-Seite konnte eine harmlose Browser-Meldung (ResizeObserver) den Bildschirm mit „JS-Fehler“ verdecken'],
      en: ['Fixed: opening a demo screen could cover the page with a "JS error" screen for a harmless browser notice (ResizeObserver)'],
      zh: ['已修复：打开演示页面时，一条无害的浏览器提示（ResizeObserver）可能以“JS 错误”遮挡页面'],
    },
  },
  {
    version: 'v106',
    date: '2026-11-11',
    changes: {
      de: [
        'Startseite: Ein Rundgang zeigt Positionen, Dividenden und Aufteilung mit Beispielwerten; jede Karte öffnet die passende Demo-Seite. Der doppelte Abschnitt „Auf einen Blick“ entfällt',
        'Keine gesperrten Bereiche mehr: Ohne eigenes Depot öffnen Positionen, Dividenden und Co. direkt mit Beispieldaten',
        'In der Demo führt „Eigenes Depot importieren“ direkt zum Import-Schritt',
        'Startseite aufgeräumt: Die Wiederherstellung einer Sicherung ist eingeklappt und stört neue Besucher nicht mehr',
      ],
      en: [
        'Start page: a tour shows positions, dividends and allocation with sample values; each card opens that demo screen. The duplicate "At a glance" section is gone',
        'No more locked screens: without a portfolio, Positions, Dividends and the others open directly with sample data',
        'In the demo, "Import your own portfolio" leads straight to the import step',
        'Tidier start page: restoring a backup is collapsed and no longer in a new visitor\'s way',
      ],
      zh: [
        '首页：导览以示例数值展示持仓、股息与配置，每张卡片打开对应的演示页面；删除重复的“一览”部分',
        '不再有锁定页面：没有组合时，持仓、股息等页面直接以示例数据打开',
        '在演示中，“导入自己的组合”直接进入导入步骤',
        '首页更简洁：恢复备份已折叠，不再打扰新访客',
      ],
    },
  },
  {
    version: 'v105',
    date: '2026-11-08',
    changes: {
      de: ['Nutzungsstatistik: Demo-Starts und erfolgreich gespeicherte Depotimporte werden ohne Depotinhalte gezählt; Abschaltung und Do Not Track bleiben wirksam.'],
      en: ['Usage statistics: count demo starts and successfully saved portfolio imports without portfolio contents; opt-out and Do Not Track remain effective.'],
      zh: ['使用统计：统计示例启动及成功保存的持仓导入，不包含投资内容；仍遵循关闭统计设置及 Do Not Track。'],
    },
  },
  {
    version: 'v104',
    date: '2026-11-05',
    changes: {
      de: ['Depotimport-Anleitung: schneller Einstieg, direkt anwählbare Schritte, konkrete Excel-Exportanleitung und Hilfe bei nicht erkannten oder falschen Beständen'],
      en: ['Holdings import guide: quick introduction, linked steps, practical Excel export instructions and help with missing or incorrect holdings'],
      zh: ['持仓导入指南：新增快速入门、步骤导航、Excel 导出说明，以及无法识别或数据错误的排查帮助'],
    },
  },
  {
    version: 'v103',
    date: '2026-10-25',
    changes: {
      de: [
        'Cookielose Nutzungsstatistik mit Umami (EU): zählt Seitenaufrufe ohne Depotdaten, respektiert „Do Not Track“',
        'Neuer Schalter „Nutzungsstatistik“ unter Einstellungen → Daten und Sicherung; Datenschutzerklärung und Fußzeile beschreiben die Statistik',
      ],
      en: [
        'Cookieless usage statistics with Umami (EU): counts page views without portfolio data and respects Do Not Track',
        'New "Usage statistics" switch under Settings → Data and backup; privacy policy and footer describe the statistics',
      ],
      zh: [
        '使用 Umami（欧盟）的无 Cookie 使用统计：统计页面访问，不含投资数据，并遵循“Do Not Track”',
        '在 设置 → 数据及备份 中新增“使用统计”开关；隐私政策和页脚已说明该统计',
      ],
    },
  },
  {
    version: 'v102',
    date: '2026-10-24',
    changes: {
      de: [
        'Suchmaschinen: Demo-Seiten, Impressum, Datenschutz und Nutzungsbedingungen haben eigene Titel, Beschreibungen und kanonische Adressen – auch ohne JavaScript',
        'App-Seiten ohne gespeichertes Depot verweisen auf die Startseite; unbekannte Adressen werden nicht mehr indexiert',
        'Sitemap, strukturierte Daten und llms.txt listen nur noch Seiten mit eigenem Inhalt; doppelte Überschrift auf der Startseite entfernt',
      ],
      en: [
        'Search engines: demo pages, legal notice, privacy policy and terms have their own titles, descriptions and canonical URLs – also without JavaScript',
        'App pages without a saved portfolio point to the start page; unknown URLs are no longer indexed',
        'Sitemap, structured data and llms.txt list only pages with their own content; duplicate heading on the start page removed',
      ],
      zh: [
        '搜索引擎：示例页面、法律声明、隐私政策和服务条款拥有各自的标题、描述和规范地址——无需 JavaScript 亦可读取',
        '未保存组合时，应用页面指向首页；未知地址不再被索引',
        '站点地图、结构化数据和 llms.txt 仅列出有独立内容的页面；移除首页重复标题',
      ],
    },
  },
  {
    version: 'v101',
    date: '2026-10-24',
    changes: {
      de: ['Neue deutsche Anleitung zum Depotimport aus Excel: direkt verlinkbare Hilfeseite mit CSV-Vorlage, fiktivem Testbestand und Hinweisen zu Importvorschau und Sicherung'],
      en: ['New German guide for importing holdings from Excel: a directly linkable help page with a CSV template, fictional sample holdings, import preview and backup guidance'],
      zh: ['新增德语 Excel 持仓导入指南：可直接访问的帮助页，提供 CSV 模板、虚构测试持仓、导入预览与备份说明'],
    },
  },
  {
    version: 'v100',
    date: '2026-10-24',
    changes: {
      de: [
        'Der Webserver speichert keine Zugriffsprotokolle mehr; das Fehlerprotokoll erfasst nur schwerwiegende Serverfehler ohne Besucherbezug',
        'Datenschutzerklärung nennt Cloudflare als Auftragsverarbeiter mit möglicher Verarbeitung in den USA und dem Sicherheits-Cookie „__cf_bm“',
        'Feedback: Die Datenschutzerklärung beschreibt den tatsächlichen Weg über dein E-Mail-Programm; der Hinweis zu Systemdaten verspricht nichts Absolutes mehr',
      ],
      en: [
        'The web server no longer stores access logs; the error log records only severe server errors without reference to visitors',
        'The privacy policy names Cloudflare as processor, with possible processing in the USA and the "__cf_bm" security cookie',
        'Feedback: the privacy policy describes the actual route via your e-mail program; the system-data hint no longer makes absolute promises',
      ],
      zh: [
        'Web 服务器不再保存访问日志；错误日志仅记录与访客无关的严重服务器错误',
        '隐私政策写明 Cloudflare 为数据处理方，可能在美国处理数据，并说明安全 Cookie“__cf_bm”',
        '反馈：隐私政策说明实际通过您的电子邮件程序发送；系统数据提示不再作绝对承诺',
      ],
    },
  },
  {
    version: 'v99',
    date: '2026-10-23',
    changes: {
      de: [
        'Export-Anleitung kennzeichnet jeden Broker als Direktimport, ungeprüft oder Vorlage; Website-Texte versprechen keine weitere Broker-Unterstützung',
        'Vorlage herunterladen: fertige CSV-Datei mit Beispielzeile je Broker; die Beispielzeile wird beim Import übersprungen. Flatex-, eToro- und Saxo-Vorlagen werden jetzt gelesen, TSV-Dateien ebenfalls',
        'Importfehler bleiben stehen, bis du sie schließt, und nennen den nächsten Schritt mit Knopf zu Anleitung, manueller Erfassung oder Transaktionen; Buchungslisten werden als solche erkannt',
        'Beim ersten Besuch gilt die Browsersprache (Deutsch, Englisch, Chinesisch); eine gespeicherte Auswahl bleibt erhalten',
        'Importvorschau auf dem Smartphone: eine Karte je Position mit Stückzahl und Wert nach dem Import, Bestätigen bleibt unten erreichbar',
        'Datenschutz-Texte beschreiben den tatsächlichen Datenfluss: Kennungen und ersatzweise Wertpapiernamen gehen für Kurse an Yahoo Finance, und Kursabfragen erscheinen im Zugriffsprotokoll des Servers; keine absoluten Versprechen mehr',
        'Startseite und FAQ versprechen nur, was Celex kann: mehrere Depots mit gemeinsamer Summe, Auswertungen je Depot',
        'Sicherheitsupdates für den Feedback-Server und seine Abhängigkeiten (body-parser, nodemailer, zod, undici, fast-uri)',
      ],
      en: [
        'The export guide marks every broker as direct import, unverified or template; site copy no longer implies support for further brokers',
        'Download template: a ready CSV file with an example row per broker; the example row is skipped on import. Flatex, eToro and Saxo templates are now read, and so are TSV files',
        'Import errors stay until you close them and name the next step, with buttons to the guide, manual entry or transactions; booking lists are recognised as such',
        'On the first visit the browser language applies (German, English, Chinese); a saved choice is kept',
        'Import preview on phones: one card per position with quantity and value after import; Confirm stays reachable at the bottom',
        'Privacy copy describes the actual data flow: identifiers, and security names as a fallback, are sent to Yahoo Finance for prices, and price lookups appear in the server access log; no absolute promises',
        'Start page and FAQ only promise what Celex does: several portfolios with a combined total, analysis per portfolio',
        'Security updates for the feedback server and its dependencies (body-parser, nodemailer, zod, undici, fast-uri)',
      ],
      zh: [
        '导出指南为每个券商标注直接导入、未核实或模板；网站文案不再暗示支持更多券商',
        '下载模板：每个券商提供含示例行的 CSV 文件，导入时自动跳过示例行。现可读取 Flatex、eToro 和 Saxo 模板以及 TSV 文件',
        '导入错误会保留到您关闭为止，并给出下一步及指南、手动添加或交易的按钮；可识别交易记录列表',
        '首次访问时采用浏览器语言（德语、英语、中文）；已保存的选择保持不变',
        '手机上的导入预览：每个持仓一张卡片，显示导入后的数量与金额；确认按钮固定在底部',
        '隐私文案如实说明数据流：查询行情时向 Yahoo Finance 发送证券标识，必要时发送证券名称，行情查询会记录在服务器访问日志中；不再作绝对承诺',
        '首页与常见问题只承诺 Celex 实际具备的功能：多个账户及合计金额，分析按账户进行',
        '反馈服务器及其依赖的安全更新（body-parser、nodemailer、zod、undici、fast-uri）',
      ],
    },
  },
  {
    version: 'v98',
    date: '2026-10-23',
    changes: {
      de: [
        'Rechtssicherheit & Live-Launch: Vollständiges Impressum nach § 5 DDG (Digitale-Dienste-Gesetz), § 18 Abs. 2 MStV sowie Verbraucherstreitbeilegung',
        'Direkt verlinkbare Rechtsseiten: /impressum, /datenschutz und /terms können direkt aufgerufen und geteilt werden',
        'Aktualisierte Datenschutzerklärung nach DSGVO und § 25 TDDDG mit Dokumentation der Client-First-Architektur, Hosting und Server-Logs',
        'Schnellnavigation im Rechtsdialog: Nahtloses Umschalten zwischen Impressum, Datenschutz und Nutzungsbedingungen per Reiter direkt im Dialog',
        'Sitemap-Aktualisierung: Alle Rechtsseiten und aktuelle Änderungsdaten für Suchmaschinen hinterlegt',
      ],
      en: [
        'Compliance & launch readiness: Complete imprint pursuant to § 5 DDG (Digital Services Act), § 18 (2) MStV, and dispute resolution',
        'Directly linkable legal routes: /impressum, /datenschutz, and /terms can be accessed, bookmarked, and shared directly',
        'Updated privacy policy under GDPR and § 25 TDDDG documenting client-first local storage, hosting, and server logs',
        'In-dialog legal tab navigation: Switch seamlessly between Imprint, Privacy Policy, and Terms of Service',
        'Sitemap update: Includes all legal URLs and fresh modification dates for search engines',
      ],
      zh: [
        '合规与上线准备：根据 DDG § 5（数字服务法）、MStV 第 18 条第 2 款及消费者争议解决条款提供完整的法律声明',
        '可直接链接的法律页面：/impressum、/datenschutz 和 /terms 支持直接访问、书签收藏与分享',
        '依据 GDPR 与 § 25 TDDDG 更新隐私政策，详细说明客户端优先本地存储、托管与服务器日志处理',
        '法律对话框标签切换：可在法律声明、隐私政策与服务条款之间即时无缝切换',
        '站点地图更新：包含所有法律页面及最新修改日期，便于搜索引擎索引',
      ],
    },
  },
  {
    version: 'v97',
    date: '2026-10-23',
    changes: {
      de: ['Import mit Bestandsvergleich: Stückzahl und Wert vorher/nachher prüfen, Bestand ersetzen oder Käufe ergänzen', 'ISIN- und Kursticker-Korrekturen pro Depot und Importformat merken; vollständige Sicherungen enthalten die Zuordnungen', 'Positionsänderungen und Löschungen in dieser Sitzung rückgängig machen, auch bei der letzten Position', 'Geführter Gerätewechsel mit vollständigem Export, Dateiprüfung und Wiederherstellungsanleitung'],
      en: ['Import comparison: review quantities and values before/after, replace holdings or add purchases', 'Remember ISIN and quote ticker corrections per portfolio and import format; complete backups include the mappings', 'Undo position edits and deletions during this session, including the final position', 'Guided device transfer with complete export, file verification and restore instructions'],
      zh: ['导入对比：检查前后数量及金额，替换持仓或追加买入', '按组合及导入格式记住 ISIN 与行情代码更正，完整备份包含映射', '本次会话可撤销持仓编辑及删除，包括最后一个持仓', '引导设备迁移：完整导出、文件验证及恢复说明'],
    },
  },
  {
    version: 'v96',
    date: '2026-10-23',
    changes: {
      de: [
        'Neu: Positionen bearbeiten & löschen – Kaufkurs, Anteile und Namen können direkt in der Positionstabelle angepasst oder entfernt werden',
        'Neu: Clientseitiger PDF-Abrechnungsimport – Wertpapierabrechnungen (Kaufbelege) von Trade Republic und Scalable Capital können direkt im Browser importiert werden (100 % lokal ohne Server)',
        'Neu: Portfolio-Report teilen – Generierung einer anonymisierbaren Share-Card mit Asset-Allokation und Rendite im Celex-Design für r/Finanzen und Foren',
        'Robustheit & Resilienz: Ausfallschutz für Kursdaten mit automatischer Umschaltung zwischen Yahoo-Endpunkten (/yf2/ ↔ /yf1/) und Offline-Cache; Service Worker aktualisiert für sofortigen Offline-Start',
      ],
      en: [
        'New: Edit & delete positions – adjust buy prices, quantities and names or remove positions directly from the positions table',
        'New: Client-side PDF statement import – trade confirmations (buy orders) from Trade Republic and Scalable Capital can now be imported directly in the browser (100% local, zero server contact)',
        'New: Share portfolio report – generate an anonymizable summary card with asset allocation and return in Celex design for r/Finanzen and social forums',
        'Resilience & robustness: quote fallback with automatic failover between endpoints (/yf2/ ↔ /yf1/) and offline cache; service worker updated for immediate offline startup',
      ],
      zh: [
        '新功能：编辑与删除持仓——可直接在持仓列表中修改买入价、数量与名称，或移除单项持仓',
        '新功能：客户端 PDF 对账单导入——直接在浏览器中导入 Trade Republic 和 Scalable Capital 的买入对账单（100% 本地运行，零服务器接触）',
        '新功能：分享投资组合报告——一键生成匿名化的资产配置与收益分享卡片，适配 Celex 终端视觉风格',
        '稳健性：行情接口容灾切换（/yf2/ ↔ /yf1/）及离线缓存；Service Worker 更新支持即刻离线启动',
      ],
    },
  },
  {
    version: 'v95',
    date: '2026-10-23',
    changes: {
      de: ['Neu: „Positionen eintragen“ – Wertpapier nach Name, ISIN oder Ticker suchen, der Kurs in EUR wird übernommen, du ergänzt nur Anzahl und Kaufkurs. Ideal für Broker ohne Positions-Export wie Trade Republic oder Scalable', 'Sicherheit: strengere Content Security Policy ohne „unsafe-inline“ für Styles', 'Fallback-Seite ohne JavaScript nennt keine „über 30 Broker“ mehr'],
      en: ['New: “Enter positions” – search a security by name, ISIN or ticker, the EUR price is filled in, you only add quantity and buy price. Ideal for brokers without a positions export such as Trade Republic or Scalable', 'Security: stricter Content Security Policy without “unsafe-inline” for styles', 'The no-JavaScript fallback page no longer claims “over 30 brokers”'],
      zh: ['新功能：“手动录入持仓”——按名称、ISIN 或代码搜索证券，自动填入欧元价格，您只需补充数量与买入价。适用于 Trade Republic、Scalable 等不提供持仓导出的券商', '安全：更严格的内容安全策略，样式不再允许 “unsafe-inline”', '无 JavaScript 的备用页面不再宣称“超过 30 家券商”'],
    },
  },
  {
    version: 'v94',
    date: '2026-10-22',
    changes: {
      de: ['Broker-Anleitungen ehrlicher: Für Broker ohne Positions-Export (u. a. Scalable, Robinhood, Trading 212, Revolut) führt die Anleitung jetzt über die CSV-Vorlage; nicht geprüfte Wege sind gekennzeichnet', 'Interactive Brokers: Flex-Query-Dateien werden jetzt korrekt gelesen (Kurs, Wert und Kaufkurs fehlten bisher)', 'CSV-Spalten in der Anleitung als übersichtliche Liste, Buttons „Vorlage kopieren“ und „CSV importieren“ neu gestaltet', 'Keine „20+ Broker“-Angabe mehr; stattdessen: Exporte vieler Broker, jeder andere über die Vorlage'],
      en: ['More honest broker guides: for brokers without a positions export (incl. Scalable, Robinhood, Trading 212, Revolut) the guide now uses the CSV template; unverified steps are labelled', 'Interactive Brokers: Flex Query files are now read correctly (price, value and buy price were missing)', 'CSV columns in the guide shown as a clear list; “Copy template” and “Import CSV” buttons redesigned', 'No more “20+ brokers” claim; instead: exports from many brokers, any other via the template'],
      zh: ['券商指南更如实：对不提供持仓导出的券商（如 Scalable、Robinhood、Trading 212、Revolut），指南改为使用 CSV 模板；未经核实的步骤已标注', 'Interactive Brokers：现可正确读取 Flex Query 文件（此前缺少价格、市值与买入价）', '指南中的 CSV 列以清晰列表显示，“复制模板”与“导入 CSV”按钮重新设计', '不再宣称“20+ 家券商”，改为：可读取多家券商导出，其他券商使用模板'],
    },
  },
  {
    version: 'v93',
    date: '2026-10-22',
    changes: {
      de: ['Broker-Anleitungen jetzt auch auf Chinesisch: Schritte und Hinweise für alle 29 Broker (bisher wurde auf Deutsch zurückgegriffen)'],
      en: ['Broker guides now also in Chinese: steps and notes for all 29 brokers (previously fell back to German)'],
      zh: ['券商导出指南现已提供中文：全部 29 家券商的步骤与提示（此前显示为德语）'],
    },
  },
  {
    version: 'v92',
    date: '2026-10-22',
    changes: {
      de: ['Anleitung Trade Republic korrigiert: Die App bietet keinen Positions-Export. Der Transaktionsexport wird noch nicht unterstützt; bis dahin Positionen über die CSV-Vorlage eintragen'],
      en: ['Trade Republic guide corrected: the app offers no positions export. Its transaction export is not supported yet; until then, enter positions using the CSV template'],
      zh: ['更正 Trade Republic 导出指南：该应用不提供持仓导出，其交易导出暂不支持；在此之前请使用 CSV 模板录入持仓'],
    },
  },
  {
    version: 'v91',
    date: '2026-10-22',
    changes: {
      de: ['Startseite spricht gezielt Anleger mit mehreren Depots an: „Für alle mit mehr als einem Depot“ und „Sparplan in der einen App, Aktien in der anderen?“'],
      en: ['Start page now speaks directly to investors with several brokers: “For anyone with more than one broker” and “Savings plan in one app, stocks in another?”'],
      zh: ['首页直接面向拥有多个证券账户的投资者：“适合拥有多个证券账户的您”与“定投在一个应用，个股在另一个？”'],
    },
  },
  {
    version: 'v90',
    date: '2026-10-22',
    changes: {
      de: ['FAQ „Wo werden meine Daten gespeichert?“ ehrlicher: Daten liegen unverschlüsselt im Browser-Speicher, mit Hinweis für geteilte Geräte'],
      en: ['FAQ “Where is my data stored?” made more honest: data sits unencrypted in browser storage, with a note for shared devices'],
      zh: ['常见问题“我的数据存储在哪里？”表述更如实：数据未加密保存在浏览器存储中，并附共用设备提示'],
    },
  },
  {
    version: 'v89',
    date: '2026-10-22',
    changes: {
      de: ['Keine „Echtzeit“-Versprechen mehr: Texte, Suchmaschinen-Beschreibungen und App-Manifest sprechen von aktuellen bzw. minütlich aktualisierten Kursen'],
      en: ['No more “real-time” promises: copy, search descriptions and the app manifest now say current or minute-by-minute prices'],
      zh: ['不再宣称“实时”：界面文字、搜索描述与应用清单改为“最新行情”或“每分钟更新”'],
    },
  },
  {
    version: 'v88',
    date: '2026-10-22',
    changes: {
      de: ['Startseite: Kursaktualisierung als „Automatisch jede Minute“ beschrieben statt „in Echtzeit“', 'FAQ korrigiert: Kurse kommen über einen eigenen Proxy von Yahoo Finance, nur Ticker und ISINs werden übertragen; das Intervall ist einstellbar'],
      en: ['Start page: price updates described as “Automatic, every minute” instead of “real-time”', 'FAQ corrected: prices come from Yahoo Finance through our own proxy, only tickers and ISINs are sent; the interval is adjustable'],
      zh: ['首页：行情更新改为“每分钟自动更新”，不再称“实时”', '更正常见问题：行情经自有代理从 Yahoo Finance 获取，仅传输股票代码和 ISIN；更新间隔可调整'],
    },
  },
  {
    version: 'v87',
    date: '2026-10-22',
    changes: {
      de: ['Startseite spricht über deinen Nutzen statt über Funktionen: z. B. „Nie wieder Kurse abtippen“ und „Sehen, wann welche Dividende kommt“', 'Kursaktualisierung korrekt beschrieben: einmal pro Minute'],
      en: ['Start page talks about what you get instead of features, e.g. “Never type in a price again” and “See which dividend arrives when”', 'Price updates described accurately: once a minute'],
      zh: ['首页从功能介绍改为讲述您的收益，例如“再也不用手动录入行情”和“清楚每笔股息何时到账”', '准确描述行情更新频率：每分钟一次'],
    },
  },
  {
    version: 'v86',
    date: '2026-10-22',
    changes: {
      de: ['Startseite schneller erfassbar: kürzere Texte mit dem Wichtigsten zuerst, keine doppelte Broker-Liste mehr im Einstieg', 'Privatsphäre-Text korrigiert: Daten bleiben auf deinem Gerät (die frühere Angabe „verschlüsselt“ traf nicht zu)'],
      en: ['Start page easier to scan: shorter copy that leads with what matters, no duplicate broker list in the hero', 'Privacy copy simplified: your portfolio stays on your device'],
      zh: ['首页更易浏览：文字更简短、重点前置，首屏不再重复券商列表', '简化隐私说明：您的投资组合保留在您的设备上'],
    },
  },
  {
    version: 'v85',
    date: '2026-10-22',
    changes: {
      de: ['Suchmaschinen- und Vorschautexte nennen jetzt korrekt 20+ unterstützte Broker statt 30+'],
      en: ['Search and link-preview descriptions now correctly state 20+ supported brokers instead of 30+'],
      zh: ['搜索与链接预览描述现已更正为支持 20+ 家券商（原为 30+）'],
    },
  },
  {
    version: 'v84',
    date: '2026-10-22',
    changes: {
      de: ['Startseite: klarere Kernaussage „Alle Depots. Ein Bildschirm.“ – nennt jetzt direkt unterstützte Broker und dass dein Import im Browser bleibt'],
      en: ['Start page: clearer core message “Every account. One screen.” – now names supported brokers and that your import stays in the browser'],
      zh: ['首页：更清晰的核心信息“所有证券账户。一屏尽览。”——直接列出支持的券商，并说明导入数据保留在浏览器中'],
    },
  },
  {
    version: 'v83',
    date: '2026-10-14',
    changes: {
      de: ['Framer Motion: die Auswahl in Umschaltern, Filtern, Diagramm-Zeiträumen und der Navigation gleitet jetzt zum neuen Eintrag', 'Positionen gleiten beim Sortieren und Filtern an ihren neuen Platz', 'Hinweise und die Rückgängig-Leiste blenden weich ein und aus; FAQ-Antworten klappen fließend auf'],
      en: ['Framer Motion: the selection in toggles, filters, chart periods and navigation now slides to the new item', 'Positions glide to their new place when sorting and filtering', 'Notices and the undo bar fade in and out smoothly; FAQ answers expand fluidly'],
      zh: ['Framer Motion：切换按钮、筛选、图表时间段与导航中的选中标记会平滑滑动到新选项', '排序与筛选时，持仓会平滑移动到新位置', '提示与撤销栏平滑淡入淡出；常见问题答案流畅展开'],
    },
  },
  {
    version: 'v82',
    date: '2026-10-14',
    changes: {
      de: ['Startseite: Abschnitte werden jetzt durch eine Achsen-Naht getrennt – Nummer und Name links, ein Maßstab mit Tick-Marken, der sich beim Scrollen aufzeichnet, und ein Zähler „01 / 05“ rechts', 'Doppelte Abschnittslabels entfernt; Abstände zwischen den Abschnitten vereinheitlicht'],
      en: ['Start page: sections are now divided by an axis seam – index and name on the left, a tick ruler that draws itself as you scroll, and a “01 / 05” counter on the right', 'Duplicate section labels removed; spacing between sections made consistent'],
      zh: ['首页：各区块之间改用坐标轴式分隔——左侧为编号与名称，中间是随滚动绘制的刻度尺，右侧显示“01 / 05”计数', '移除重复的区块标签；统一区块间距'],
    },
  },
  {
    version: 'v81',
    date: '2026-10-12',
    changes: {
      de: ['Deutlich schneller: Bereiche sind nach einem Wechsel in unter 0,3 s fertig statt bis zu 1 s – keine gestaffelten Einblendungen mehr, Tabellen erscheinen sofort', 'Alle Bereiche und Panels werden nach dem Start im Hintergrund vorgeladen, kein Ladeplatzhalter mehr beim ersten Öffnen', 'Ladebildschirm verschwindet nach 0,4 s statt 1,8 s', 'Zahlen springen schneller auf den neuen Wert; Simulationsergebnisse folgen dem Regler ohne Verzögerung'],
      en: ['Much snappier: views are ready in under 0.3 s after a switch instead of up to 1 s – no staggered entrances, tables appear instantly', 'All views and panels are preloaded in the background after start, no loading placeholder on first open', 'Loading screen clears after 0.4 s instead of 1.8 s', 'Figures reach their new value faster; simulation results follow the slider without lag'],
      zh: ['明显更快：切换页面后 0.3 秒内即可完成显示，此前最长 1 秒——取消逐个淡入效果，表格即时出现', '启动后在后台预加载所有页面与面板，首次打开不再显示加载占位', '加载画面 0.4 秒后消失，此前为 1.8 秒', '数字更快更新到新值；模拟结果随滑块即时变化'],
    },
  },
  {
    version: 'v80',
    date: '2026-10-11',
    changes: {
      de: ['Mehr Luft: Text klebt nicht mehr am Rand von Buttons, Pills, Tags und Karten (mindestens 12 px seitlich, 8 px bei kleinen Tags)', 'Panel-Kopfzeilen wachsen mit, wenn der Titel auf dem Handy umbricht, statt über den Rand zu laufen'],
      en: ['More breathing room: text no longer hugs the edge of buttons, pills, tags and cards (at least 12 px at the sides, 8 px on small tags)', 'Panel headers grow when a title wraps on phones instead of spilling over their border'],
      zh: ['更舒展：按钮、胶囊标签、标签和卡片中的文字不再紧贴边缘（两侧至少 12 px，小标签至少 8 px）', '手机端标题换行时，面板标题栏会随之增高，不再溢出边框'],
    },
  },
  {
    version: 'v79',
    date: '2026-10-11',
    changes: {
      de: ['Typografie: alle Schriftgrößen auf der festen Skala, nichts mehr unter 10 px', 'Abstände: alle Lücken und Innenabstände im 4/8-px-Raster', 'Touch-Ziele auf dem Handy mindestens 44 px (Zeitraum-Auswahl, Export)', 'Aufgeräumt: Filterzeile in Panels ohne Kasten im Kasten, News-Filter unter der Kopfzeile, Verlauf-Umschalter einzeilig, Kennzahlen mit mehr Luft, auf dem Handy kein abgeschnittener Bereichsname mehr'],
      en: ['Typography: every font size on the fixed scale, nothing below 10 px', 'Spacing: all gaps and paddings on the 4/8 px grid', 'Touch targets on phones at least 44 px (period picker, export)', 'Tidied: filter row inside panels no longer a box within a box, news filter below the header, history toggle on one line, more room around key figures, no truncated screen name on phones'],
      zh: ['字体：所有字号统一到固定字号体系，不再小于 10 px', '间距：所有间隙与内边距符合 4/8 px 网格', '手机端触控区域至少 44 px（时间段选择、导出）', '整理：面板内筛选行不再框中套框，新闻筛选位于标题下方，历史切换按钮单行显示，关键数字留白更充足，手机端不再显示被截断的页面名称'],
    },
  },
  {
    version: 'v78',
    date: '2026-10-11',
    changes: {
      de: ['Startseite: Grundprinzipien als asymmetrisches Raster statt drei gleicher Karten, Privatsphäre als Hauptkarte', 'Klarere Texte: konkrete Aussagen statt Werbefloskeln, durchgehende Abschnittsnummern, weniger „100 %“', 'Footer: kein verirrtes „Details“-Label mehr über den Spalten', 'Buttons geben beim Klicken spürbar nach'],
      en: ['Start page: core principles in an asymmetric grid instead of three equal cards, with privacy as the lead card', 'Clearer copy: concrete statements instead of marketing phrases, consistent section numbers, fewer “100%” claims', 'Footer: no stray “Details” label above the columns', 'Buttons now give a subtle press on click'],
      zh: ['首页：核心原则改为非对称布局，不再是三张相同的卡片，隐私作为主卡片', '文案更清晰：用具体描述代替营销用语，章节编号连贯，减少“100%”字样', '页脚：栏目上方不再出现多余的“Details”标签', '按钮点击时有轻微按压反馈'],
    },
  },
  {
    version: 'v77',
    date: '2026-10-09',
    changes: {
      de: ['Positionen: Kopfzeile aufgeräumt – Suche und Export rechts, Filter in eigener Zeile; auf dem Handy volle Suchbreite und sichtbarer Hinweis auf weitere Filter', 'Kontrast: Monatsnamen der Dividenden-Heatmap, Verlauf-Umschalter, ISIN-Kopiersymbol und Footer-Trenner jetzt mindestens 4,5:1 bzw. 3:1', 'Buttons: einheitliche Höhen im Footer, Guide-Button bündig zum Inhalt, Löschen-Symbol im Journal statt Textzeichen'],
      en: ['Positions: tidier header – search and export on the right, filters on their own row; full-width search on phones with a visible hint that more filters scroll', 'Contrast: dividend heatmap month names, history source toggle, ISIN copy icon and footer separators now at least 4.5:1 or 3:1', 'Buttons: consistent heights in the footer, guide button aligned with content, journal delete uses an icon instead of a text glyph'],
      zh: ['持仓：标题栏更整洁——搜索与导出位于右侧，筛选单独一行；手机端搜索全宽，并提示可滑动查看更多筛选', '对比度：股息热力图月份、历史数据来源切换、ISIN 复制图标及页脚分隔符现至少达到 4.5:1 或 3:1', '按钮：页脚按钮高度统一，指南按钮与内容对齐，日志删除改用图标而非文字符号'],
    },
  },
  {
    version: 'v76',
    date: '2026-10-09',
    changes: {
      de: ['Neu: Steuerübersicht Dividenden je Jahr (brutto, Quellensteuer, netto) mit CSV-Export', 'Installierbar als App und offline nutzbar nach dem ersten Besuch', 'Schnellerer Start: deutlich kleineres CSS, Panels laden erst beim Öffnen, Schriften vorab geladen', 'Leere Ansichten bieten jetzt direkt die nächste Aktion (CSV importieren, Import-Anleitung)', 'Barrierefreiheit: Diagramme mit Screenreader-Beschreibung, Monatsbalken per Tastatur bedienbar', 'Sicherheit: Server läuft ohne Root-Rechte, keine Drittanbieter-Skripte mehr erlaubt'],
      en: ['New: dividend tax overview per year (gross, withholding, net) with CSV export', 'Installable as an app and usable offline after the first visit', 'Faster start: much smaller CSS, panels load on first open, fonts preloaded', 'Empty views now offer the next action directly (import CSV, import guide)', 'Accessibility: charts described for screen readers, month bars usable by keyboard', 'Security: server runs without root, no third-party scripts allowed any more'],
      zh: ['新增：按年份的股息税务概览（税前、预扣税、税后），支持导出 CSV', '可安装为应用，首次访问后可离线使用', '启动更快：CSS 大幅缩小，面板首次打开时才加载，字体预加载', '空白视图现在直接提供下一步操作（导入 CSV、导入指南）', '无障碍：图表提供屏幕阅读器描述，月度柱状图可用键盘操作', '安全：服务器不再以 root 运行，不再允许第三方脚本'],
    },
  },
  {
    version: 'v75',
    date: '2026-10-09',
    changes: {
      de: ['Feinschliff nach UI-Grundlagen: alle Abstände im 4/8-px-Raster, 16 px Seitenrand auf dem Handy, Sekundärtext mit mindestens 4,5:1 Kontrast auf jeder Fläche, Vergleichsauswahl im Verlauf bricht mobil nicht mehr um'],
      en: ['Polish per UI fundamentals: all spacing on the 4/8 px grid, 16 px side margin on phones, secondary text at least 4.5:1 contrast on every surface, benchmark picker no longer breaks on phones'],
      zh: ['依据 UI 基础规范优化：所有间距符合 4/8 px 网格，手机端两侧留白 16 px，次要文字在所有背景上对比度至少 4.5:1，走势图对比选项在手机端不再断行'],
    },
  },
  {
    version: 'v74',
    date: '2026-10-09',
    changes: {
      de: ['Browser-Tabs: kurze, eindeutige Titel wie „Positionen · Celex“, damit mehrere offene Tabs unterscheidbar sind; Suchmaschinen-Titel gekürzt und vereinheitlicht – ohne Depotwerte im Titel'],
      en: ['Browser tabs: short, distinct titles such as "Positions · Celex" so several open tabs can be told apart; search titles shortened and unified – no portfolio figures in the title'],
      zh: ['浏览器标签：采用“持仓 · Celex”等简短且易区分的标题，便于识别多个标签页；搜索标题已缩短并统一，标题中不显示资产数值'],
    },
  },
  {
    version: 'v73',
    date: '2026-10-09',
    changes: {
      de: ['Farben: auch die letzte lila Diagrammfarbe entfernt – ab der sechsten Kategorie fasst „Andere“ zusammen; verbliebene Verläufe durch Muster ersetzt; Absturzseite füllt die volle Breite'],
      en: ['Colours: the last purple chart colour removed – from the sixth category on, "Other" groups the rest; remaining gradients replaced with patterns; crash screen fills the full width'],
      zh: ['配色：移除最后一种紫色图表颜色——第六个类别起归入“其他”；剩余渐变改为图案；崩溃页面铺满全宽'],
    },
  },
  {
    version: 'v72',
    date: '2026-10-09',
    changes: {
      de: [
        'Farben: kein Lila mehr – Hervorhebungen, Fokus und „Live“ in ruhigem Himmelblau, Diagramme in Azur, Ocker, Petrol, Rost und Stahlblau, Verlauf im Footer entfernt',
        'Echte Icons statt Emojis und Zeichen-Symbolen; neue Absturzseite mit klarer Aktion „Neu laden“',
        'Klarere Hierarchie: größere Seitentitel, die wichtigste Kennzahl jeder Zeile steht vorn',
        'Ladezustände als Platzhalter in Form der Inhalte statt Spinner oder Text',
        'Bewegung: Seiten, Panels, Tabellenzeilen und Diagramme bauen sich beim Öffnen auf, Donut und Balken zeichnen sich ein',
      ],
      en: [
        'Colours: no more purple – highlights, focus and "live" in a calm sky blue, charts in azure, ochre, teal, rust and steel, footer gradient removed',
        'Real icons instead of emojis and glyphs; new crash screen with a clear "Reload" action',
        'Clearer hierarchy: larger page titles, the key figure of each row leads',
        'Loading states as placeholders shaped like the content instead of spinners or text',
        'Motion: pages, panels, table rows and charts build up on open; donut and bars draw themselves in',
      ],
      zh: [
        '配色：去除紫色——高亮、焦点与“实时”改为柔和天蓝，图表采用蔚蓝、赭石、青绿、铁锈与钢蓝，移除页脚渐变',
        '以真实图标取代表情符号与字符图标；全新崩溃页面，提供明确的“重新加载”操作',
        '层级更清晰：页面标题更大，每行最重要的指标居前',
        '加载状态改为与内容形状一致的占位块，不再使用转圈或文字',
        '动效：页面、面板、表格行与图表在打开时依次呈现，环形图与柱状图逐步绘制',
      ],
    },
  },
  { version: 'v71', date: '2026-10-04', changes: {
    de: ['Kennzahlen und Begriffserklärungen näher am Inhalt; sichtbare Filterübersicht, gespeicherte Scrollpositionen und klare Lade-, Fehler- und Speichermeldungen.', 'Schutz ungespeicherter Eingaben, CSV-Diagnose mit Zeile und Feld sowie transparente Import-Ersetzungen.', 'Gebührenbasis erklärt, erwartete und erfasste Dividenden getrennt und letzter gestarteter Backup-Export sichtbar. Tastatur, schmale Zoomansichten und große Depots geprüft; unnötige Speicherlesevorgänge reduziert.'],
    en: ['Figures and explanations close to the content; visible filter summaries, remembered scroll positions and clear loading, failure and save feedback.', 'Protection for unsaved inputs, CSV diagnostics with row and field, and transparent import replacements.', 'Explained fee basis, separate expected and recorded dividends, and last started backup export. Keyboard, narrow zoom-equivalent layouts and large portfolios checked; unnecessary storage reads reduced.'],
    zh: ['指标及解释靠近内容，显示筛选汇总、记住滚动位置并明确加载、失败及保存状态。', '保护未保存输入，CSV错误提示行及字段，并说明导入替换情况。', '解释费用基准，分开预计及已录股息并显示上次备份导出。检查键盘、缩窄布局及大组合，减少多余存储读取。'],
  } },
  { version: 'v70', date: '2026-10-04', changes: {
    de: ['Klare Hauptaktion je Ansicht; Einstellungen nach Sprache, Darstellung und Daten gegliedert, selten genutzte Optionen eingeklappt.', 'Hilfreiche leere Ansichten mit nächsten Schritten und zurücksetzbaren Filtern. Größere mobile Tippflächen und zugängliche Buchungstabellen.'],
    en: ['A clear main action per view; settings grouped by language, display and data, with less-used options collapsed.', 'Helpful empty views with next steps and resettable filters. Larger mobile touch targets and accessible transaction tables.'],
    zh: ['各视图提供清晰主要操作，设置按语言、显示及数据分类，折叠不常用选项。', '空视图提供下一步及重置筛选，扩大移动端点击区域并改善交易表格的可访问性。'],
  } },
  { version: 'v69', date: '2026-10-04', changes: {
    de: ['Optionale Journal-, Risiko- und Rebalancing-Werkzeuge sind aufklappbar; Hinweise führen direkt zur passenden Ansicht.', 'Einheitliche Eingabehilfe und lokalisierte Validierung für Datum und Beträge. Datenquelle und Kursstand sind in jeder Datenansicht sichtbar.', 'Vollständige Aufgabenabläufe für Depotimport, Buchungssuche, Sparziel und Wiederherstellung einer exportierten Sicherung geprüft.'],
    en: ['Optional journal, risk and rebalancing tools are collapsible; notices link directly to the relevant view.', 'Shared input guidance and localized validation for dates and amounts. Data sources and quote freshness are visible in every data view.', 'Complete task flows verify portfolio import, transaction search, savings goals and restoration of an exported backup.'],
    zh: ['可折叠日志、风险及再平衡工具，提示可直接跳转至相关视图。', '日期及金额提供统一输入帮助和本地化验证，各数据视图展示来源及行情状态。', '验证组合导入、交易搜索、储蓄目标及导出备份恢复的完整流程。'],
  } },
  { version: 'v68', date: '2026-10-04', changes: {
    de: ['Leerraum unter dem Footer behoben: Unsichtbare Dateifelder bleiben im Scrollcontainer.', 'Klarere Orientierung je Ansicht, sichtbare Suche auch auf Mobilgeräten und weniger wiederholte Informationen.', 'Begriffe und Kennzahlen werden verständlich erklärt; vollständige Sicherung und CSV-Export klar getrennt. Datenlöschung erfordert eine Bestätigung.'],
    en: ['Fixed empty space below the footer by containing hidden file inputs within the scroll area.', 'Clearer guidance for each view, visible search on mobile and fewer repeated details.', 'Plain-language explanations of terms and figures; complete backup is distinguished from CSV export. Data deletion requires confirmation.'],
    zh: ['修复页脚下的空白，隐藏文件输入保持在滚动区域内。', '各视图提供清晰说明，移动端可直接搜索，并减少重复信息。', '通俗解释术语及指标，明确区分完整备份与CSV导出，删除数据需确认。'],
  } },
  { version: 'v67', date: '2026-10-04', changes: {
    de: ['Globale lokale Suche für Positionen, Buchungen, Unteransichten und Einstellungen; Marktsuche nur nach ausdrücklicher Aktivierung.', 'Sitzungsbezogene Rücknahme wichtiger Planungs- und Buchungsänderungen sowie eigene Sparziele mit Fortschritt und Monatsrate.', 'Tastatur-Sprung zum Hauptinhalt, reduzierte Bewegung, bedarfsgesteuertes Laden schwerer Ansichten und paginierte Datenlisten.'],
    en: ['Global local search for positions, transactions, views and settings; market search requires explicit activation.', 'Session undo for important planning and transaction changes, plus savings goals with progress and monthly contributions.', 'Keyboard skip to main content, reduced motion, on-demand loading of heavy views and paginated data lists.'],
    zh: ['全局本地搜索持仓、交易、视图及设置，市场搜索需主动启用。', '本次会话撤销重要规划与交易修改，储蓄目标展示进度与每月金额。', '键盘跳至主内容、减少动画、按需加载复杂视图及数据列表分页。'],
  } },
  { version: 'v66', date: '2026-10-04', changes: {
    de: ['Gespeicherte Unteransichten für Journal, Transaktionen, Analysen, Planung und Sicherung; Übersicht der Änderungen seit dem letzten Besuch.', 'Sparplan-Kalender mit Cashbedarfsrechnung und Rebalancing-Vorschau für Käufe, Verkäufe und Gebühren.', 'Eigener Vergleichsmaßstab mit festen ETF-Proxygewichten, gemeinsamen historischen Kursdaten und transparenter Datenbasis.'],
    en: ['Saved views for journal, transactions, analysis, planning and backup; summary of changes since the previous visit.', 'Savings plan calendar with cash forecasts and rebalancing preview for buys, sells and fees.', 'Custom benchmark with fixed ETF proxy weights, common historical prices and a transparent data basis.'],
    zh: ['保存日志、交易、分析、规划及备份视图，并显示自上次访问的变化。', '定投日历提供现金需求预测，再平衡预览支持买卖及费用。', '自定义基准采用固定ETF权重、共同历史价格及透明数据依据。'],
  } },
  {
    version: 'v65', date: '2026-10-04',
    changes: {
      de: ['Vollständige JSON-Sicherung und Wiederherstellung aller persönlichen Depots, Journale, Ziele, Importprofile und Einstellungen.', 'Broker-CSV-Spaltenzuordnung mit gespeicherten Profilen sowie getrennte Depots mit Gesamtübersicht.', 'Cashkonto mit Transaktionsabgleich, Datenprüfzentrum und Gebührenanalyse nach Zeitraum und Position. Cash-Dividenden werden nicht doppelt gezählt; uneinheitliche Renditebasen bleiben gesperrt.'],
      en: ['Complete JSON backup and restore for all personal portfolios, journals, targets, import profiles and settings.', 'Broker CSV column mapping with saved profiles and separate portfolios with a combined overview.', 'Cash account reconciliation, data quality center and fee analysis by period and position. Cash dividends are not double-counted; inconsistent return bases remain unavailable.'],
      zh: ['完整JSON备份及恢复所有个人组合、日志、目标、导入映射及设置。', '券商CSV列映射支持保存配置，各组合保持独立并提供总览。', '现金账户交易核对、数据检查中心及按期间与持仓分析费用。现金股息不重复计入，基准不一致时不显示收益率。'],
    },
  },
  {
    version: 'v64', date: '2026-10-04',
    changes: {
      de: ['Importvorschau mit Korrekturen und Rücknahme inklusive Depotjournal.', 'Lokales Transaktionsjournal mit CSV-Prüfung und expliziter Geldflussübernahme; Konzentrationsanalyse mit importierbaren Fondsbestandteilen.', 'Erklärung der Depotwertänderung mit Kurs-, FX- und Bestandsanteilen; einstellbare lokale Hinweise und anonymisierbarer PDF-Druckbericht.'],
      en: ['Import preview with corrections and rollback including the portfolio journal.', 'Local transaction ledger with CSV validation and explicit cash flow transfer; concentration analysis with importable fund constituents.', 'Portfolio value change attribution for prices, FX and quantities; configurable local notices and anonymizable PDF print report.'],
      zh: ['导入预览支持更正及包含组合日志的恢复。', '本地交易日志支持CSV验证及手动现金流同步，集中度分析支持导入基金成分。', '组合价值变化区分价格、汇率及数量影响；可配置本地提示及匿名PDF打印报告。'],
    },
  },
  {
    version: 'v63',
    date: '2026-10-03',
    changes: {
      de: ['Lokales Depotjournal mit täglichen Ständen, Geldflüssen, Dividenden, JSON-Sicherung und nachvollziehbarer Modified-Dietz-Renditeschätzung.', 'Kursqualität pro Position mit CSV-, Cache-, Abruf- und Fehlerstatus sowie Zeitstempel.', 'Drei vergleichbare Simulationsszenarien mit optionalen Gebühren und Inflation; eigene Zielallokation mit Abweichungen und rechnerischer Anpassung.', 'Zeiträume, Filter und Arbeitsansichten werden lokal gespeichert. Hilfe und Footer-Links sind einklappbar; Demo und echtes Depot bleiben getrennt.'],
      en: ['Local portfolio journal with daily states, cash flows, dividends, JSON backup and an explained Modified Dietz return estimate.', 'Per-position quote quality with CSV, cache, fetch and failure states plus timestamps.', 'Three simulation scenarios with optional fees and inflation; custom target allocation with deviations and illustrative adjustments.', 'Periods, filters and working views are stored locally. Help and footer links collapse; demo and personal portfolios stay isolated.'],
      zh: ['本地投资组合日志支持每日状态、现金流、股息、JSON 备份及修正迪茨法收益率估算。', '逐持仓显示行情来源、缓存、获取及失败状态和时间戳。', '三种模拟情景可计入费用及通胀；自定义目标配置显示偏差与计算调整。', '期间、筛选及工作视图保存在本地。帮助与页脚链接可折叠，示例与个人组合保持隔离。'],
    },
  },
  {
    version: 'v62',
    date: '2026-10-03',
    changes: {
      de: ['Demo- und Echtdaten sauber getrennt; fehlgeschlagene und teilweise Kursabfragen erhalten bestehende Werte und zeigen einen ehrlichen Status.', 'Gespeicherte Sortierung, monatliche Dividendensummen und Tastaturbedienung korrigiert.', 'Finanzbereich mit kompakterem Footer und klareren Bedienelementen überarbeitet; Datenschutzhinweise aktualisiert.'],
      en: ['Separated sample and real portfolios; failed and partial quote requests preserve existing values and show an accurate status.', 'Fixed saved sorting, monthly dividend totals and keyboard controls.', 'Refined the terminal with a compact footer and clearer controls; updated privacy information.'],
      zh: ['区分示例与真实投资组合；失败及不完整行情请求保留原有数据并显示准确状态。', '修复保存的排序、月度股息合计及键盘操作。', '优化金融界面页脚与控件，并更新隐私说明。'],
    },
  },
  {
    version: 'v61',
    date: '2026-10-03',
    changes: {
      de: ['Neue Landingpage mit großzügiger Typografie, interaktiver Portfolio-Vorschau und optionaler 3D-Kurve.', 'Zeiträume und Kurvenpunkte per Maus, Touch oder Tastatur erkunden. Beispielwerte sind klar gekennzeichnet.', 'Responsives Layout, reduzierte Bewegung und bei Bedarf geladene 3D-Ansicht mit Pause außerhalb des Sichtbereichs.', 'Externe Umami-Tracking-Einbindung entfernt, damit die Startseite dem Datenschutzversprechen entspricht.'],
      en: ['Redesigned landing page with editorial typography, an interactive portfolio preview and an optional 3D chart.', 'Explore periods and chart points with mouse, touch or keyboard. Sample values are clearly labelled.', 'Responsive layout, reduced-motion support and an on-demand 3D view that pauses off screen.', 'Removed external Umami tracking to align the landing page with its privacy promise.'],
      zh: ['全新首页，采用简洁排版、交互式投资组合预览和可选的三维图表。', '通过鼠标、触控或键盘探索时间范围及图表数据点，示例数据清晰标注。', '响应式布局，支持减少动态效果，三维视图按需加载并在屏幕外暂停。', '移除外部 Umami 跟踪，使首页符合隐私承诺。'],
    },
  },
  {
    version: 'v60',
    date: '2026-10-03',
    changes: {
      de: [
        'Radikal aufgeräumte Landingpage nach Apple- & Linear-Vorbild: Vollständige Entfernung unruhiger 3D-WebGL-Animationen zugunsten eines fokussierten, blitzschnellen und seriösen Finanzterminals',
        'Direkt erreichbare Terminal-Dropzone: CSV-Import und Demo-Start sind sofort im Blickfeld platziert, ganz ohne langwieriges Scrollen',
        'Interaktiver „+ weitere Broker“-Badge: Nahtlose Verlinkung zur detaillierten Broker-Anleitung direkt aus der Hero-Sektion',
        'Prägnante Kernprinzipien ohne Klammerzusätze: Drei übersichtliche Säulen (Datenschutz, Live-Kurse, Auswertungen) mit direkter, schnörkelloser Typografie ohne überflüssige Füllwörter',
        'Maximale Lade- & Scroll-Performance: Drastische Reduzierung des initialen JavaScript-Bundles und vollständige Beseitigung von GPU-Laufzeitlast auf Laptops und Mobilgeräten',
      ],
      en: [
        'Streamlined Apple- & Linear-Grade Landing Experience: Removed abstract 3D WebGL animations in favor of a fast, distraction-free, and professional financial terminal',
        'Instantly Accessible Terminal Dropzone: CSV drop and interactive demo actions are now directly accessible above the fold without endless scrolling',
        'Interactive "+ and more" Broker Badge: Direct shortcut to comprehensive broker import instructions right from the hero section',
        'Crisp Core Principles Without Parentheses Clutter: Three balanced cards (Privacy, Real-Time Markets, Analytics) with direct, confident specifications and zero marketing filler',
        'Instant Load & Battery-Friendly Scrolling: Drastically decreased initial JavaScript payload and zero continuous GPU draw on laptops and mobile devices',
      ],
      zh: [
        '极致简练的 Apple 与 Linear 风格产品首页：彻底移除晦涩冗余的 3D WebGL 动画，打造专注于投资数据的高效极简金融工作台',
        '触手可及的终端导入中心：CSV 拖拽与演示 Demo 入口置于首屏核心位置，无需繁琐冗长的滚动查找',
        '交互式“+ 更多券商”标签：在主页头部直接一键直达支持的所有券商导入指南与导出步骤',
        '清晰干练的核心特性看板：三大核心支柱（纯本地隐私、实时行情、深度分析）采用直观干脆的指标展示，彻底去除括号与多余修饰词',
        '极速秒开与零 GPU 负载：大幅精简首屏 JavaScript 打包体积，消除笔记本电脑与移动端设备的显卡功耗与卡顿',
      ],
    },
  },
  {
    version: 'v59',
    date: '2026-10-03',
    changes: {
      de: [
        'Apple-Grade 3D Terminal Showcase: Hochwertiges Space-Black-Titan-Gehäuse mit polierter Fasen-Lichtkante, Saphirglas-Display, organischer 3D-Wachstumskurve im Apple-Stocks-Design und konzentrischen Allokations-Ringen',
        'Verständliche Privatsphäre ohne IT-Kauderwelsch: Technische Fachbegriffe durch klare, transparente Nutzersprache ersetzt („Deine Finanzen gehören nur dir“, 100% privat auf dem eigenen Gerät, keine Registrierung)',
        'Perfekt austarierte Typografie & Spacing: Großzügige Polsterung und ausgewogene Zeilenabstände in den Feature-Karten ohne gequetschten Text an den Rändern',
        'Optimierte 3D-Laufzeit-Performance: Vollständige Entfernung pixeliger 2D-Canvas-Billboard-Texturen für gestochen scharfe Vektor- & Mesh-Darstellung bei butterweichen 60/120 fps',
      ],
      en: [
        'Apple-Grade 3D Terminal Showcase: Space Black Titanium chassis with chamfered mirror rim, sapphire front display, Apple Stocks-grade luminous growth spline, and Activity-inspired concentric allocation toruses',
        'Human-Centric Privacy Communication: Replaced technical IT jargon with crystal-clear consumer messaging (100% private on your device, zero registration, no cloud storage)',
        'Refined Typography & Card Spacing: Generous padding and balanced line heights across landing cards eliminate cramped text touching border edges',
        'Optimized 3D Runtime Performance: Eliminated pixelated 2D canvas billboard sprites for razor-sharp physical meshes and fluid 60/120fps fly-through rendering',
      ],
      zh: [
        'Apple 级 3D 终端硬件展台：深空黑钛金属机身搭配倒角反光亮边、蓝宝石玻璃面板、Apple Stocks 级立体收益增长曲线与同心圆环资产配置架构',
        '通俗易懂的隐私保障说明：剔除晦涩的技术术语，采用直观清晰的人性化表达（“数据仅属于您自己”、100% 保存在个人设备、无需账号密码）',
        '舒适的排版与边距间距：全面优化卡片内边距与文字行距，彻底解决文字贴边拥挤问题',
        '优化的 3D 渲染性能：移除低质 2D 画布看板贴图，全面采用高精度三维实体网格，带来 60/120 帧极致流畅体验',
      ],
    },
  },
  {
    version: 'v58',
    date: '2026-10-03',
    changes: {
      de: [
        'Kritische Datenintegrität bei Demo-Beendigung: Das Verlassen des Demo-Modus oder Klick auf das Celex-Logo stellt das zuvor gespeicherte Portfolio aus dem Browser-Speicher verlustfrei wieder her, statt es zu löschen',
        'Mathematisch präzise Dividendenrendite: Korrektur der Portfoliorendite auf die reale mathematische Definition (Gesamtausschüttung / Gesamtvermögen) und Normierung der Einzelwertrenditen',
        'Konsistente Währungsumrechnung in der Simulation: Multi-Währungs-Normalisierung verhindert Verzerrungen bei monatlichen Sparraten in Fremdwährungen (USD/GBP)',
        'Robuste Ticker-Auflösung in Performance-Charts: Automatischer Abruf unaufgelöster ISINs direkt nach dem Import für sofortige, lückenlose Historiencharts',
      ],
      en: [
        'Critical Data Integrity on Demo Exit: Exiting demo mode or clicking the Celex logo now safely restores the user\'s real stored portfolio from localStorage without data loss',
        'Mathematically Exact Dividend Yield: Fixed portfolio yield calculation to the true formula (total annual dividends / portfolio value) and normalized asset yield ratios',
        'Consistent Multi-Currency Simulation: Base currency normalization prevents compounding distortion for monthly savings entered in non-EUR currencies (USD/GBP)',
        'Proactive Ticker Resolution in Performance Charts: Instant symbol lookup for newly imported positions ensures continuous performance history charts',
      ],
      zh: [
        '演示模式退出时的数据安全性修复：退出 Demo 或点击 Celex 标志时完整恢复 localStorage 中保存的真实投资组合，彻底防止数据意外丢失',
        '股息收益率计算逻辑修正：统一按“年度分红总额 / 组合总现值”计算投资组合平均股息率，修复个股收益率百分比显示',
        '多货币投资模拟计算校准：统一定投储蓄计算基准，避免 USD/GBP 计价下的多重货币换算失真',
        '业绩走势图股票代码主动解析：导入 CSV 后自动查询未缓存代码，确保资产走势曲线即时完整呈现',
      ],
    },
  },
  {
    version: 'v57',
    date: '2026-10-02',
    changes: {
      de: [
        'TradingView-Grade 3D-Finanz-Workstation: Echte physikalische Materialien (MeshStandardMaterial) mit Glanz- und Reflexionskanten, dreidimensionale Candlesticks mit Dochtstäben & Volumenbalken, sowie drei leuchtende 3D-EMA-Röhren (EMA 9, 21, 55)',
        'Butterweiche kontinuierliche Kamera-Spline: Totzonenfreie Kamerafahrt ohne Scroll-Sprünge, per-Frame gedämpft für ein flüssiges, hochgradig immersives 60/120-fps-Erlebnis',
        'Kinoreifes 3-Punkt-Studiolicht & Tiefennebel: Elegante Ausleuchtung mit Spekular-Highlights, weichem Atmosphärennebel und lebendigem Tick-Pulsieren am Ausbruchs-Kerzenhoch',
        'Gestochen scharfe High-DPI-3D-Badges: Verdoppelte Texturauflösung (512×160) für kristallklare Typografie auf Retina- und 4K-Displays',
      ],
      en: [
        'TradingView-Grade 3D Financial Workstation: Full physical materials (MeshStandardMaterial) with specular edge highlights, realistic 3D candlesticks with wick rods & volume histogram pillars, and three glowing 3D EMA tube ribbons (EMA 9, 21, 55)',
        'Silky Continuous Camera Spline: Zero dead zones and no stepped jumps, exponentially damped per frame for fluid 60/120fps fly-through motion',
        'Cinematic 3-Point Studio Lighting & Atmospheric Fog: Directional key light with specular glints, soft depth fog, and real-time live market tick pulsing at the breakout peak',
        'Razor-Sharp High-DPI 3D Badges: Doubled texture resolution (512×160) for crystal-clear typography on Retina and 4K displays',
      ],
      zh: [
        'TradingView 级 3D 金融交易工作台：全面采用物理材质（MeshStandardMaterial）与高光反光边缘，立体 K 线柱配备金属细针上下影线与成交量柱状图，搭配三条流光溢彩的 3D 均线管道（EMA 9、21、55）',
        '丝滑连续的相机航拍曲线：消除滚动停滞死区，逐帧指数级物理平滑阻尼，呈现 60/120 帧极致流畅的运镜体验',
        '电影级三点摄影棚灯光与景深雾化：柔和边缘漫反射、深邃黑色背景融合与突破高点的呼吸式实时行情脉冲',
        '超清 Retina 3D 标牌：纹理分辨率提升至 512×160，在视网膜屏与 4K 显示器上呈现毫无锯齿的清晰字体',
      ],
    },
  },
  {
    version: 'v56',
    date: '2026-10-02',
    changes: {
      de: [
        'Nahtlos morphingfähiges 3D-Portfolio-Terminal: Ersetzt unzusammenhängende Einzelobjekte durch ein einzelnes, zusammenhängendes Terminal. Das Display kippt fließend in ein isometrisches Trading-Raster, lässt 3D-Candlesticks & Moving Averages emporsteigen, morpht organisch in den Allokations-Donut & Dividenden-Wasserfall und dockt schließlich auf der CSV-Landebahn an',
        'Kontinuierliche mathematische Übergänge: Hermite-Interpolation (Smoothstep) über alle Scroll-Meilensteine hinweg garantiert butterweiche Verwandlungen ohne Pop-ins oder unlogische Brüche',
        'Perfekt abgestimmte Kontraste & Badges: Optimierte Lesbarkeit aller 12 Dividenden-Säulen und zentrierter Air-Gapped-Status für ein klares, professionelles Gesamtbild',
      ],
      en: [
        'Seamlessly Morphing 3D Portfolio Terminal: Replaces disjointed separate objects with a single, cohesive terminal slate. The display smoothly tilts into an isometric trading grid, extrudes 3D candlesticks & moving averages, organically morphs into the asset allocation donut & dividend waterfall, and docks onto the CSV landing runway',
        'Continuous Mathematical Transitions: Hermite interpolation (smoothstep) across all scroll milestones ensures buttery smooth transformations without abrupt pop-ins or visual breaks',
        'Refined Contrast & Badges: Enhanced legibility across all 12 dividend waterfall pillars and balanced air-gapped status indicators for a polished, professional look',
      ],
      zh: [
        '无缝连续形变的 3D 投资组合终端：将零散脱节的独立模型重构为一个浑然一体的数字化终端板。显示屏平滑倾斜为等距交易网格，立体升起 K 线走势与均线彩带，随后自然汇聚形变为资产配置圆环与 12 个月股息瀑布柱，最终稳稳降落在 CSV 跑道停泊台',
        '全周期连续数学插值过渡：基于 Hermite smoothstep 算法平滑衔接各滚动节点，告别生硬突变与元素突现',
        '对比度与标签细节优化：提升 12 根股息立柱与离线加密徽章的视觉对比度，呈现纯粹专业质感',
      ],
    },
  },
  {
    version: 'v55',
    date: '2026-10-02',
    changes: {
      de: [
        'Themengetreue 3D-Finanzmodelle: Massiver 3D-Tresor mit Verschlussrad & Bullion-Coin (Datenschutz), 3D-Candlestick-Chart mit Moving Average & Ticker-Badges (NVDA, AAPL, MSFT), sowie 3D-Asset-Allokations-Donut mit 12-Monats-Dividenden-Wasserfall',
        'Großzügige Typografie & Box-Freiräume: Karten und Telemetrie-Blöcke bieten dem Text jetzt komfortablen Raum zu den Rändern (36–40 px Innenabstand, entspannte Zeilenhöhen)',
        'Sofort lebendiger Demo-Modus: Vollständig gezeichnete historische Performance-Kurve und kompletter Dividenden-Ausschüttungskalender ohne Verzögerung oder Ladespinner',
      ],
      en: [
        'Domain-accurate 3D Financial Visualizations: Heavy 3D bank vault with combination wheel & bullion coin (privacy), 3D candlestick trading chart with moving average ribbon & ticker badges (NVDA, AAPL, MSFT), and extruded 3D asset allocation donut with 12-month dividend waterfall',
        'Generous Box Spacing & Typography: Cards and telemetry blocks now provide comfortable breathing room away from borders (36–40px padding, relaxed line heights)',
        'Instant Alive Demo Mode: Fully rendered historical performance curve and populated dividend distribution calendar without delays or spinners',
      ],
      zh: [
        '贴合主题的 3D 金融可视化：3D 保险库门与资产金币（隐私安全）、带均线与股票标签（NVDA、AAPL、MSFT）的 3D K线交易图表、立体资产配置环与 12 个月股息瀑布柱状图',
        '宽裕的文本与盒子内边距：叙事卡片与遥测数据区留出充分呼吸空间（36–40px 内边距，舒适行高），杜绝文字贴边压迫感',
        '即开即用的演示模式：完整绘制的历史业绩曲线与股息分红日历，无需等待网络请求或加载指示器',
      ],
    },
  },
  {
    version: 'v54',
    date: '2026-10-02',
    changes: {
      de: [
        '3D-Scroll-Experience: Neuer interaktiver Scrollytelling-Showcase auf der Startseite mit Three.js und GSAP',
        '4 Stationen im Kameraflug: Privater Null-Wissen-Tresor (100 % lokal), weltweites Kursnetzwerk mit animierten Kapitalflüssen, 3D-Terminal-Analytik und Runway-Launchpad',
        'Interaktive Kapitel-Steuerung mit reaktiver Maus-Neigung, Live-Telemetrie und nahtlosem CSV-Dropzone-Docking',
      ],
      en: [
        '3D Scroll Experience: New interactive scrollytelling showcase on the start page with Three.js and GSAP',
        '4 Fly-through chapters: Zero-knowledge cryptographic vault (100% local), global exchange mesh with animated capital flow arcs, 3D terminal analytics, and runway launchpad',
        'Interactive chapter navigation with reactive mouse tilt, live telemetry, and seamless CSV dropzone docking',
      ],
      zh: [
        '3D 滚动体验：基于 Three.js 和 GSAP 的首页全新交互式滚动叙事展示',
        '4 大连续漫游篇章：零知识私密保险库（100% 本地）、带动态资本流动弧线的全球行情网络、3D 终端分析层级与跑道启动台',
        '交互式章节导航，支持灵敏的鼠标视角倾斜、实时遥测数据显示及与 CSV 拖拽区的无缝停泊',
      ],
    },
  },
  {
    version: 'v53',
    date: '2026-10-02',
    changes: {
      de: ['Export-Anleitung: Broker haben jetzt ihr eigenes Icon im Linien-Stil (21 Broker), lokal eingebunden – es werden keine Logos von fremden Servern geladen'],
      en: ['Export guide: brokers now show their own line-art icon (21 brokers), bundled locally – no logos are loaded from third-party servers'],
      zh: ['导出指南：券商现显示各自的线条风格图标（21 家），均为本地内置，不会从第三方服务器加载任何标志'],
    },
  },
  {
    version: 'v52',
    date: '2026-10-02',
    changes: {
      de: [
        'Behoben: Absturz („Render Error“) im Dividenden-Tab',
        'Footer: Inhalte, Spalten und Schriftzug blenden jetzt wirklich beim Hinscrollen ein – Abschnitt für Abschnitt, sobald er ins Bild kommt',
        'FAQ: Antworten haben jetzt Abstand und eine feine Trennlinie zur Frage',
      ],
      en: [
        'Fixed: crash ("Render Error") in the Dividends tab',
        'Footer: content, columns and wordmark now genuinely reveal on scroll – section by section as each comes into view',
        'FAQ: answers now have spacing and a fine divider below the question',
      ],
      zh: [
        '修复：股息页面崩溃（“Render Error”）',
        '页脚：内容、栏目与品牌字样现在会在滚动时逐段显现，进入视野即呈现',
        '常见问题：答案与问题之间增加间距和细分隔线',
      ],
    },
  },
  {
    version: 'v51',
    date: '2026-10-02',
    changes: {
      de: [
        'Startseite: größerer 3D-Globus mit den wichtigsten Börsen – gerade geöffnete Handelsplätze sind violett markiert, der Globus neigt sich mit der Maus',
        'Startseite: Upload-Fläche, Aktionen und Funktionsliste bauen sich beim Öffnen nacheinander auf',
        'Footer: bewegte 3D-Linienlandschaft aus Kursverläufen hinter dem Schriftzug; Inhalte und Schriftzug erscheinen beim Hinscrollen',
      ],
      en: [
        'Start page: larger 3D globe with the major exchanges – markets open right now are marked in violet, and the globe leans with your pointer',
        'Start page: drop zone, actions and feature list build up in sequence on load',
        'Footer: moving 3D landscape of price curves behind the wordmark; content and wordmark reveal as you scroll down',
      ],
      zh: [
        '首页：更大的 3D 地球，标注全球主要交易所——当前开市的交易所以紫色标记，地球随鼠标轻微倾斜',
        '首页：上传区、操作按钮与功能列表在打开时依次呈现',
        '页脚：品牌字样后方新增动态 3D 行情曲线景观；滚动到页脚时内容与字样依次显现',
      ],
    },
  },
  {
    version: 'v50',
    date: '2026-10-02',
    changes: {
      de: [
        'Neue Bedienelemente: Schalter, Buttons, Dialoge und Seitenpanels laufen auf HeroUI und Radix – mit sauberem Fokus, Escape zum Schließen und besserer Bedienung per Tastatur und Screenreader',
        'Simulation: präzisere Schieberegler mit Tastatursteuerung',
        'Flüssigere Zahlenanimationen und ein ruhig laufendes Ticker-Band',
        'Import-Seite: dezenter 3D-Drahtgitter-Globus als Hintergrund',
        'Sicherheit: Schutz vor Spam über das Feedback-Formular, gesperrter Fremdzugriff auf den Kurs-Proxy, nur noch sichere Links in den News, alle bekannten Sicherheitslücken in Abhängigkeiten behoben',
      ],
      en: [
        'New controls: switches, buttons, dialogs and side panels now run on HeroUI and Radix – with proper focus handling, Escape to close and better keyboard and screen reader support',
        'Simulation: more precise sliders with keyboard control',
        'Smoother number animations and a steadier ticker band',
        'Import page: subtle 3D wireframe globe in the background',
        'Security: spam protection for the feedback form, the price proxy is closed to other sites, only safe links in news, all known dependency vulnerabilities fixed',
      ],
      zh: [
        '全新控件：开关、按钮、对话框与侧边面板基于 HeroUI 与 Radix，焦点管理更完善，可按 Esc 关闭，键盘与读屏支持更好',
        '模拟页：滑块更精准，并支持键盘操作',
        '数字动画更流畅，行情滚动条更平稳',
        '导入页：新增低调的 3D 线框地球背景',
        '安全：反馈表单防垃圾提交，行情代理禁止外站调用，新闻仅开放安全链接，已修复全部已知依赖漏洞',
      ],
    },
  },
  {
    version: 'v49',
    date: '2026-09-15',
    changes: {
      de: [
        'Universelle Command Palette (Strg+K / ⌘K): Vollständige globale Suche nach beliebigen Aktien, ETFs, Indizes und Krypto (auch außerhalb des Portfolios via Yahoo Finance)',
        'Live-Kursvorschau: Automatische Kurs- und Prozentanzeige für weltweite Suchergebnisse mit Direktlink zu Yahoo Finance Quotes & Charts',
        'Tastatur-Navigation im Suchfeld: Pfeiltasten (↑/↓) zur schnellen Auswahl, Enter zur Ausführung und flüssiges Auto-Scrolling',
        'Erweiterte Befehle & News: Schneller Zugriff auf alle Bereiche, Einstellungen, Shortcuts, Changelog, Feedback und passende Nachrichten-Schlagzeilen',
      ],
      en: [
        'Universal Command Palette (Ctrl+K / ⌘K): Full global search across any stock, ETF, index, or crypto (including instruments outside your portfolio via Yahoo Finance)',
        'Live quote preview: Automatic price and 24h percentage badges for global market search results with direct Yahoo Finance quote links',
        'Keyboard navigation: Arrow keys (↑/↓) to cycle through results, Enter to execute, and smooth active item scrolling',
        'Extended actions & news: Instant access to all app screens, settings, shortcuts, changelog, feedback, and matching cached news headlines',
      ],
      zh: [
        '全局命令面板 (Ctrl+K / ⌘K)：支持全网股票、ETF、指数与加密货币搜索（包括未在投资组合中的标的，接入 Yahoo Finance）',
        '实时行情预览：全球搜索结果自动展示最新股价与当日涨跌幅，并支持一键打开 Yahoo Finance 详情',
        '键盘快速导航：支持方向键 (↑/↓) 切换、Enter 确认选择，并带平滑自动滚动',
        '拓展操作与新闻：秒级直达所有功能页面、设置项、快捷键、更新日志、反馈以及相关新闻头条',
      ],
    },
  },
  {
    version: 'v48',
    date: '2026-09-15',
    changes: {
      de: [
        'Power-User & Tastatur-Steuerung: Schnellsuch-Fokus über „/" in den Positionen sowie Zeilennavigation mit j / k, Enter für Detailaufruf und c für ISIN-Kopieren',
        'Börsen-Status & Währungs-Schnellwechsler: Live-Indikator für XETRA- und US-Handelszeiten in der Statusleiste sowie direkter Währungswechsel per Klick auf die Währung',
        'Tagesperformance-Filter: Neue Filterchips „Heute +" und „Heute -" in den Positionen für schnelle Tagesgewinner/-verlierer-Analysen',
        'Automatischer Snapshot-Rollback: Lokale Sicherung des Portfolios vor jedem CSV-Import mit bequemer Wiederherstellung in den Einstellungen',
        'Interaktiver Dividenden-Monatsfilter: Klick auf Monatsbalken filtert Tabelle und Ausschüttungsdetails auf den gewählten Monat',
      ],
      en: [
        'Power user keyboard controls: instant search focus with "/" in positions, row navigation via j / k, Enter to open quote and c to copy ISIN',
        'Market status & quick currency toggle: real-time indicator for XETRA and US market hours in status bar, one-click currency cycling',
        'Daily performance filters: new "Today +" and "Today -" filter chips in positions for fast daily mover tracking',
        'Automatic snapshot rollback: local portfolio backup before every CSV import with one-click restore in Settings',
        'Interactive dividend month filter: clicking a month bar filters both payout details and table to the selected month',
      ],
      zh: [
        '高效键盘控制：在持仓页按“/”快速聚焦搜索，j / k 键导航行，Enter 打开详情，c 键复制 ISIN',
        '市场开盘状态与币种快切：状态栏实时显示 XETRA 与美股交易状态，点击币种一键切换',
        '日内涨跌筛选：持仓页新增“今日上涨”与“今日下跌”标签，秒查当日强势与弱势股',
        '导入前自动备份：每次导入 CSV 前自动保存上一版本快照，可在设置中一键恢复',
        '股息月份交互筛选：点击月份柱状图联动筛选派息详情与下方明细表',
      ],
    },
  },
  {
    version: 'v47',
    date: '2026-09-15',
    changes: {
      de: [
        'Charts nach DS-v2: Verlaufs- und Projektionskurve in Ink statt Grün/Blau, Dividendenbalken in Ink mit Cream für den gewählten Monat, Slider-Griffe in Cream — Richtung zeigt weiterhin das Delta',
        'Übersicht: Verlaufs-Panel wiederholt das Nettovermögen nicht mehr (der Wert wich vom Live-Wert ab, weil die Historie beim letzten Schluss endet); Bereichslabel „1J"/„1Y" je nach Sprache',
        'Simulation heißt jetzt „Projektion" statt „Portfolio-Verlauf"; Tabellenköpfe vertikal zentriert; gewählte Sektor-/Regionszeile mit Cream-Kante',
        'Übersetzungen: Ticker-Status („Aktiv"), Statusleiste ohne Portfolio („Kein Portfolio"), „Generische CSV" im Guide, „Position" statt „Position / ISIN" in der Übersicht',
        'Tastenkürzel-Dialog listet j / k / Enter / Esc für den News-Feed; Changelog mit Ring-Punkten statt Funkel-Icons; drei nie definierte CSS-Tokens ersetzt; Phone-KPI-Labels zweizeilig statt abgeschnitten',
      ],
      en: [
        'Charts per DS-v2: history and projection lines in ink instead of green/blue, dividend bars in ink with cream for the selected month, slider thumbs in cream — direction still lives in the delta',
        'Overview: the history panel no longer repeats the net worth (it differed from the live figure because history ends at the last close); range label "1J"/"1Y" follows the language',
        'Simulation panel is titled "Projection" instead of "Portfolio history"; table headers vertically centred; selected sector/region row carries the cream edge',
        'Translations: ticker status ("Active"), status bar without a portfolio ("No portfolio"), "Generic CSV" in the guide, "Position" instead of "Position / ISIN" on the overview',
        'Shortcuts dialog lists j / k / Enter / Esc for the news feed; changelog with ring dots instead of sparkle icons; three never-defined CSS tokens replaced; phone KPI labels wrap instead of truncating',
      ],
      zh: [
        '图表遵循 DS-v2：历史与预测曲线改为墨色而非绿/蓝，股息柱状图为墨色、选中月份为奶油色，滑块为奶油色 — 涨跌方向仍由 delta 表示',
        '概览：历史面板不再重复显示净资产（该值与实时值不一致，因历史止于上一收盘）；区间标签「1J」/「1Y」随语言变化',
        '模拟面板标题改为「预测」而非「投资组合历史」；表头垂直居中；选中的行业/地区行带奶油色边线',
        '翻译：行情状态（「活跃」）、无投资组合时的状态栏（「无投资组合」）、指南中的「通用 CSV」、概览中的「持仓」替代「持仓 / ISIN」',
        '快捷键对话框列出新闻页的 j / k / Enter / Esc；更新日志使用环形圆点替代闪光图标；替换三个未定义的 CSS 令牌；手机端 KPI 标签换行而非截断',
      ],
    },
  },
  {
    version: 'v46',
    date: '2026-09-15',
    changes: {
      de: [
        'Neue Mono-Schrift: Martian Mono ersetzt JetBrains Mono für Zahlen, Ticker, ISINs und alle Mono-Labels — eigenständiger, mit Breitenachse auf 87,5 % für dichte Tabellen. Variable Schrift, selbst gehostet, OFL',
      ],
      en: [
        'New mono face: Martian Mono replaces JetBrains Mono for figures, tickers, ISINs and all mono labels — more distinctive, width axis at 87.5 % for dense tables. Variable font, self-hosted, OFL',
      ],
      zh: [
        '新等宽字体：Martian Mono 取代 JetBrains Mono，用于数字、代码、ISIN 及所有等宽标签 — 更具辨识度，宽度轴设为 87.5% 以适应密集表格。可变字体，自托管，OFL',
      ],
    },
  },
  {
    version: 'v45',
    date: '2026-09-15',
    changes: {
      de: [
        'Neue UI-Schrift: Instrument Sans ersetzt Inter — gleiche Foundry wie die Display-Serif Instrument Serif, Schrift und Überschriften teilen jetzt Proportionen. Variable Schrift (400–600) in einer 30-KB-Datei statt drei, weiterhin selbst gehostet',
        'Kritisches Inline-CSS in index.html setzte den Body fest auf Inter und überstimmte das Design-Token — behoben',
      ],
      en: [
        'New UI face: Instrument Sans replaces Inter — same foundry as the display serif Instrument Serif, so text and headings now share proportions. Variable font (400–600) in one 30 KB file instead of three, still self-hosted',
        'Critical inline CSS in index.html pinned the body to Inter and overrode the design token — fixed',
      ],
      zh: [
        '新界面字体：Instrument Sans 取代 Inter — 与展示衬线体 Instrument Serif 同一字体厂，正文与标题比例统一。可变字体（400–600）单文件 30 KB 替代三个文件，仍为自托管',
        'index.html 中的关键内联 CSS 将正文固定为 Inter 并覆盖了设计令牌 — 已修复',
      ],
    },
  },
  {
    version: 'v44',
    date: '2026-09-15',
    changes: {
      de: [
        'Content Security Policy: Skripte nur aus eigener Quelle und Umami, keine Inline-Skripte, keine Fremdbilder, Verbindungen nur zu eigenen Proxies und Umami; Header gelten jetzt in jeder nginx-Location (vorher gingen sie in Locations mit eigenem add_header verloren)',
        'Weitere Header: Cross-Origin-Opener-Policy, Cross-Origin-Resource-Policy, erweiterte Permissions-Policy',
        'Broker-Guide: Monogramme statt Favicon-Abfragen bei Google — keine Anfrage mehr an Dritte (DS-v2 §9)',
        'Crash-Anzeige als externe Datei statt Inline-Skript, damit die CSP ohne unsafe-inline auskommt',
      ],
      en: [
        'Content Security Policy: scripts only from own origin and Umami, no inline scripts, no third-party images, connections only to own proxies and Umami; headers now apply in every nginx location (previously lost in locations with their own add_header)',
        'More headers: Cross-Origin-Opener-Policy, Cross-Origin-Resource-Policy, extended Permissions-Policy',
        'Broker guide: monograms instead of Google favicon lookups — no request to third parties any more (DS-v2 §9)',
        'Crash notice as an external file instead of an inline script so the CSP works without unsafe-inline',
      ],
      zh: [
        '内容安全策略：脚本仅来自自有源和 Umami，无内联脚本，无第三方图片，连接仅限自有代理和 Umami；安全头现在在每个 nginx location 中生效（此前在自定义 add_header 的 location 中丢失）',
        '更多安全头：Cross-Origin-Opener-Policy、Cross-Origin-Resource-Policy、扩展的 Permissions-Policy',
        '券商指南：以首字母标记替代 Google 图标查询，不再向第三方发出请求（DS-v2 §9）',
        '崩溃提示改为外部文件而非内联脚本，使 CSP 无需 unsafe-inline',
      ],
    },
  },
  {
    version: 'v43',
    date: '2026-09-15',
    changes: {
      de: [
        'CSV-Import abgesichert: Dateien über 5 MB und Nicht-Textdateien werden vor dem Lesen abgewiesen, maximal 2000 Positionen, Steuerzeichen entfernt, Felder gekürzt, keine NaN/Infinity-Werte im Speicher',
        'Verständliche Import-Fehler: Hinweis unter der Drop-Zone bzw. Toast beim globalen Drag & Drop statt stillem Abbruch',
        'CSV-Export gegen Formel-Injection: Zellen, die mit =, +, − oder @ beginnen, werden neutralisiert, damit Tabellenkalkulationen sie nicht ausführen',
        'Feedback-Endpunkt: 32 KB Body-Limit, 5 Einsendungen pro 10 Minuten und IP, Kategorie-Whitelist, E-Mail-Prüfung, keine SMTP-Interna in Fehlermeldungen',
      ],
      en: [
        'CSV import hardened: files over 5 MB and non-text files are refused before reading, 2000 positions maximum, control characters stripped, fields capped, no NaN/Infinity reaches storage',
        'Clear import errors: a notice under the drop zone or a toast on global drag & drop instead of a silent abort',
        'CSV export protected against formula injection: cells starting with =, +, − or @ are neutralised so spreadsheets never evaluate them',
        'Feedback endpoint: 32 KB body limit, 5 submissions per 10 minutes per IP, category whitelist, email validation, no SMTP internals in error responses',
      ],
      zh: [
        'CSV 导入加固：超过 5 MB 的文件和非文本文件在读取前被拒绝，最多 2000 条持仓，去除控制字符，字段截断，存储中不会出现 NaN/Infinity',
        '清晰的导入错误提示：拖放区下方显示提示，全局拖放时显示 Toast，而非静默中止',
        'CSV 导出防公式注入：以 =、+、− 或 @ 开头的单元格会被中和，电子表格不会执行它们',
        '反馈接口：32 KB 请求体上限，每 IP 每 10 分钟 5 次提交，类别白名单，邮箱校验，错误响应不泄露 SMTP 内部信息',
      ],
    },
  },
  {
    version: 'v41',
    date: '2026-09-15',
    changes: {
      de: [
        'Phone: Kennzahlen-Leiste in einer kompakten Zeile statt drei, Filter-Chips im News-Tab scrollen statt zu überlaufen, News-Zeile mit voller Titelbreite und Quelle/Tag darunter',
        'Phone: „Mehr"-Menü als Bottom-Sheet mit Icons und 44 px hohen Zeilen; Dialoge sitzen oben, damit die Tastatur sie nicht verdeckt; Schalter und Segment-Buttons mit größerer Touch-Fläche',
        'Laptop (1024–1199 px): Zwei-Spalten-Raster stapelt, damit die Top-Positionen-Tabelle nicht abgeschnitten wird; Positions-Kopfzeile bricht um, Tabelle mit niedrigerer Mindestbreite',
      ],
      en: [
        'Phone: KPI bar as one compact row instead of three, news filter chips scroll instead of overflowing, news rows give the headline full width with source and tag beneath',
        'Phone: "More" menu as a bottom sheet with icons and 44 px rows; dialogs anchor to the top so the keyboard does not cover them; switches and segment buttons get larger touch targets',
        'Laptop (1024–1199 px): two-column grids stack so the top-positions table is not cut off; positions header wraps, table has a lower minimum width',
      ],
      zh: [
        '手机：KPI 栏改为单行紧凑布局，新闻筛选标签可滚动而不溢出，新闻行标题占满宽度，来源与标签置于下方',
        '手机：「更多」菜单改为底部弹出面板，带图标和 44 px 高的行；对话框固定在顶部以免被键盘遮挡；开关与分段按钮触控区域更大',
        '笔记本（1024–1199 px）：双栏网格堆叠以避免头部持仓表被截断；持仓标题栏自动换行，表格最小宽度降低',
      ],
    },
  },
  {
    version: 'v39',
    date: '2026-09-15',
    changes: {
      de: [
        'News nach Tagen gegliedert: „Heute", „Gestern" und Datum als Zwischenzeile innerhalb der Gruppen',
        'Ticker-Tag in der News-Zeile ist klickbar und setzt den Filter; Filter-Chips zeigen die Anzahl der Meldungen',
        'Tastatur im News-Feed: j / k wählen die Zeile, Enter öffnet, Esc hebt die Auswahl auf',
        'Footer: Datenschutz, AGB und Impressum stehen nur noch in der unteren Leiste, nicht mehr doppelt in der Spalte',
      ],
      en: [
        'News grouped by day: "Today", "Yesterday" and the date as a divider inside each group',
        'Ticker tag on a news row is clickable and sets the filter; filter chips show the headline count',
        'Keyboard in the news feed: j / k select a row, Enter opens it, Esc clears the selection',
        'Footer: privacy policy, terms and imprint live only in the bottom bar, no longer duplicated in the column',
      ],
      zh: [
        '新闻按日期分组：「今天」「昨天」及日期作为分组内的分隔行',
        '新闻行中的代码标签可点击并设置筛选；筛选标签显示新闻数量',
        '新闻页键盘操作：j / k 选择行，Enter 打开，Esc 取消选择',
        '页脚：隐私政策、服务条款和法律声明仅保留在底栏，不再在栏目中重复',
      ],
    },
  },
  {
    version: 'v38',
    date: '2026-09-15',
    changes: {
      de: [
        'Kurs-Flash-Präzision: Live-Kurse blinken nach dem Laden nur noch auf, wenn sie sich tatsächlich verändert haben — kein pauschales Aufleuchten beim ersten Start',
        'Stabile Ticker-Updates: Berechnungen und Timer laufen außerhalb der Render-Phase ohne Nebeneffekte',
        'Reibungsloser Demo-Wechsel: CSV-Importe leiten zuverlässig auf die Hauptansicht weiter und bleiben bei Browser-Vor/Zurück synchronisiert',
        'Vollständiger Allokations-Drilldown: „Sonstige" filtert und zeigt nun alle verbleibenden Positionen der Sektoren und Regionen an',
        'Performance-Chart Absicherung: Korrektes Rendering auch bei Zeiträumen mit einzelnen Datenpunkten',
        'Bereinigte Zeitangaben: Einheitliche Übersetzungsschlüssel für relative Zeitstempel und News',
      ],
      en: [
        'Precise price flash: quotes only flash upon real price changes — no false-positive flash on initial application start',
        'Stable ticker updates: quote comparisons and timers run outside the render phase without side effects',
        'Seamless demo navigation: CSV imports reliably redirect to the root view and stay synchronized with browser back/forward',
        'Complete allocation drilldown: "Other" now correctly filters and displays all remaining positions for sectors and regions',
        'Performance chart safeguard: handles date ranges with single data points gracefully without division by zero',
        'Cleaned relative time strings: unified translation keys for relative timestamps and news articles',
      ],
      zh: [
        '精准行情闪烁：仅在价格发生真实变动时闪烁 — 消除首次启动时的全量误闪烁',
        '行情指示栏防重入：比对计算与计时器移至渲染周期外，杜绝副作用',
        '演示模式导航同步：导入 CSV 可靠跳转至主视图，完美支持浏览器前进与后退',
        '资产配置下钻修复：「其他」类别现可正确筛选并展示所有其余行业与地区持仓',
        '走势图表安全防护：避免单数据点历史区间的除零异常',
        '相对时间文案规范：统一时效与新闻相对时间的翻译键',
      ],
    },
  },
  {
    version: 'v37',
    date: '2026-09-15',
    changes: {
      de: [
        'Tablet-Layout (600–1023 px): Sidebar wird zum Icon-Rail, KPI-Leiste bricht um statt zu scrollen, Positions-Kopfzeile passt sich an',
        'Phone: Footer-Buttons und breite Tabellen laufen nicht mehr aus dem Bild; Tabellen zeigen einen Scroll-Hinweis am rechten Rand',
        'Lebendige Zahlen: Kennzahlen, Hero-Wert und Positionswerte ticken zum neuen Wert, Kursänderungen blitzen grün oder rot auf, Live-Alter neben dem Live-Punkt',
        'Verknüpfte Charts: Donut und Legende in der Allokation reagieren aufeinander, Dividendenbalken und Kalender zeigen denselben Monat, Verlaufskurve zeichnet sich ein',
        'News-Tab: Portfolio- und Markt-News getrennt gruppiert, Ticker-Tag trägt die Tagesbewegung, gelesene Meldungen bleiben markiert, Feed wird parallel geladen und 10 Minuten zwischengespeichert',
        'Footer: „Browser-Speicher" zeigt Positionen und belegten Speicher und öffnet direkt „Daten & Cache" in den Einstellungen',
        'Filter-Chips in den Positionen mit Lucide-Icons statt Emoji',
      ],
      en: [
        'Tablet layout (600–1023 px): sidebar collapses to an icon rail, KPI bar wraps instead of scrolling, positions header adapts',
        'Phone: footer buttons and wide tables no longer overflow the viewport; tables show a scroll hint on the right edge',
        'Live figures: KPIs, hero value and position values tick to their new value, price changes flash green or red, data age next to the live dot',
        'Linked charts: donut and legend on Allocation respond to each other, dividend bars and calendar highlight the same month, history line draws in',
        'News tab: portfolio and market news grouped separately, ticker tag carries the day move, opened headlines stay marked, feed loads in parallel and is cached for 10 minutes',
        'Footer: "Browser storage" shows positions and space used and opens Settings directly on "Data & cache"',
        'Positions filter chips use Lucide icons instead of emoji',
      ],
      zh: [
        '平板布局（600–1023 px）：侧边栏收起为图标栏，KPI 栏自动换行而非滚动，持仓标题栏自适应',
        '手机：页脚按钮和宽表格不再溢出视口；表格右侧显示滚动提示',
        '数字实时跳动：KPI、首页净值和持仓数值平滑过渡到新值，价格变化闪烁绿色或红色，实时点旁显示数据时效',
        '联动图表：资产配置的环形图与图例相互响应，股息柱状图与日历高亮同一月份，历史曲线逐步绘出',
        '新闻页：持仓新闻与市场新闻分组显示，代码标签显示当日涨跌，已读新闻保持标记，并行加载并缓存 10 分钟',
        '页脚：「浏览器存储」显示持仓数与占用空间，并直接打开设置中的「数据与缓存」',
        '持仓筛选标签改用 Lucide 图标替代表情符号',
      ],
    },
  },
  {
    version: 'v36',
    date: '2026-09-14',
    changes: {
      de: [
        'Persönliche Übersicht: Begrüßung nach Tageszeit, Datum und Nettovermögen-Karte mit Live-Indikator, Tages- und Gesamt-Delta sowie Donut der Asset-Klassen',
        'Kennzahlen mit Kontext: Unrealisierter Gewinn und 24h-Änderung tragen ihre prozentuale Veränderung als Richtungs-Tag direkt neben dem Betrag',
        'Leere Zustände mit klarer nächster Aktion: Dividenden, News und Allokation zeigen Icon, Überschrift, Erklärung und einen „Jetzt aktualisieren"-Button statt nur einem Hinweistext',
        'Import-Fortschritt auf einen Blick: Datei-Karte mit Name, Größe, Prozent und Fortschrittsbalken während des CSV-Imports',
      ],
      en: [
        'Personal overview: time-of-day greeting, date and a net-worth card with live indicator, daily and total delta, plus an asset-class donut',
        'Numbers with context: unrealized gain and 24h change carry their percentage change as a direction tag right next to the amount',
        'Empty states with a clear next action: dividends, news and allocation show an icon, headline, explanation and a "Refresh now" button instead of a bare hint',
        'Import progress at a glance: file card with name, size, percent and a progress bar while the CSV is being imported',
      ],
      zh: [
        '个性化概览：按时段问候、日期，以及带实时指示、当日与累计涨跌和资产类别环图的净资产卡片',
        '数字自带上下文：未实现收益与 24 小时变化在金额旁直接显示百分比方向标签',
        '空状态带明确下一步：股息、新闻和配置页面显示图标、标题、说明和"立即刷新"按钮，而非仅一行提示',
        '导入进度一目了然：CSV 导入期间显示文件卡片，包含名称、大小、百分比和进度条',
      ],
    },
  },
  {
    version: 'v35',
    date: '2026-09-13',
    changes: {
      de: [
        'Großzügiges, luftiges Footer-Design: Typografie, Abstände, Pill-Buttons (38px) und 4-Spalten-Grid entzerrt für souveräne Lesbarkeit ohne Quetschung',
        'Perfektionierte Teaser-Ausrichtung: Nur der Teaser-Bereich bis zur horizontalen Trennlinie ist im Ruhezustand sichtbar – Status-Badges und Link-Grid werden erst beim Scrollen enthüllt',
        'Dynamische Höhenkalibrierung: Automatische Anpassung an Textumbrüche, Bildschirmauflösungen und Sprachen via ResizeObserver',
      ],
      en: [
        'Spacious, breathable footer design: Typography, spacing, pill buttons (38px), and 4-column grid expanded for clear readability without crowding',
        'Perfected teaser alignment: Only the teaser section down to the separator line is visible at rest – trust badges and link grid are revealed upon scrolling',
        'Dynamic height calibration: Automatic adaptation to text wrapping, display sizes, and languages via ResizeObserver',
      ],
      zh: [
        '更宽敞大气的页脚设计：提升文字尺寸、优化间距、加大 38px 胶囊按钮并展开四列网格，布局清晰舒展不再紧绷',
        '完美分割线贴合：静止时仅展示到分割线为止的引导栏，信任徽章与链接导航仅在向下滚动时展示',
        '动态视口自适应：通过 ResizeObserver 实时感知文字换行、屏幕分辨率与多语言变化并精准对齐',
      ],
    },
  },
  {
    version: 'v34',
    date: '2026-09-13',
    changes: {
      de: [
        'Exakte Trennlinien-Ausrichtung: Nur der obere Teaser-Bereich bis zur Trennlinie ist als Abschluss sichtbar, der restliche Footer wird erst beim Scrollen enthüllt',
        'Präzise Broker-Direktverlinkung im Footer: Klick auf Trade Republic, Scalable, IBKR etc. öffnet direkt den passenden Tab und klappt die Anleitung mit CSV-Vorlage aus',
        'Direkter CSV-Upload aus dem Broker-Guide: Dateien können nun sofort im Guide hochgeladen und eingelesen werden',
        'Intelligente Footer-Produktnavigation: Klick auf Produktbereiche führt direkt zum Zielbildschirm (im Leerzustand inkl. sofortigem Demo-Start) mit sanftem Scroll nach oben',
        'Interaktive Footer-Elemente: Klickbare Trust-Badges (Kurs-Refresh, Datenschutz), Einstellungs-Shortcut für Cache/Speicher und klickbares Brand-Logo',
      ],
      en: [
        'Exact separator line alignment: Only the teaser strip up to the divider line is visible initially, with the rest of the footer revealed upon scrolling',
        'Direct broker links in footer: Clicking Trade Republic, Scalable, IBKR etc. instantly opens the matching tab and expands the broker guide with CSV template',
        'Direct CSV upload from broker guide: Import portfolio CSV files directly within the expanded broker instructions',
        'Smart footer product navigation: Clicking feature links now routes directly to the target view (auto-loading demo on empty state) and scrolls smoothly to top',
        'Interactive footer elements: Clickable trust badges (quote refresh, privacy), settings shortcut for cache/storage, and clickable brand logo',
      ],
      zh: [
        '精准分割线视口对齐：默认仅显示分割线以上的 Teaser 引导区域，完整页脚网格在滚动时优雅展开',
        '页脚券商精准直达：点击 Trade Republic、Scalable、IBKR 等直接切换至对应分类并展开指南与 CSV 模版',
        '券商指南内置直接上传：支持在展开的券商说明中直接选择并导入投资组合 CSV 文件',
        '智能页脚产品导航：点击功能链接直接跳转目标页面（空状态下自动加载演示数据）并平滑滚动至顶部',
        '全面交互式页脚：可点击的信任徽章（刷新行情、查看隐私）、本地存储设置入口以及可点击品牌主页',
      ],
    },
  },
  {
    version: 'v33',
    date: '2026-09-13',
    changes: {
      de: [
        'Neuer High-End Footer inspiriert von Taito & Agiloft im Celex DS-v2 Design',
        'Top Teaser CTA Strip („Dein Portfolio auf Autopilot“) mit Direktzugriff auf Demo & Broker-Anleitung',
        'Live Trust & Status Strip mit pulsierendem Yahoo Finance Indikator, 100% Client-Side & DSGVO-Garantie',
        '4-spaltiges Navigations-Grid für Produkt, 20+ Broker-Exporte, Entwickler-Ressourcen und Datenschutz/Recht',
        'Dezentes Celex Strategy Display-Wasserzeichen und Back-to-Top Navigation mit Smooth-Scroll',
      ],
      en: [
        'New high-end design footer inspired by Taito & Agiloft in Celex DS-v2 aesthetics',
        'Top teaser CTA strip ("Your portfolio on autopilot") with one-click interactive demo & CSV export guide',
        'Live Trust & Status strip featuring pulsing Yahoo Finance indicator, 100% client-side & GDPR privacy assurance',
        '4-column navigation grid for product features, 20+ broker exports, developer resources, and legal terms',
        'Atmospheric Celex Strategy display watermark and smooth back-to-top scroll navigation',
      ],
      zh: [
        '全新高端页脚设计，融合 Taito 与 Agiloft 风格，采用 Celex DS-v2 视觉系统',
        '顶部 CTA 引导条（“让您的投资组合进入自动驾驶”）支持一键开启交互式演示与券商指南',
        '实时状态与安全信任指示条，展示 Yahoo Finance 实时行情、100% 客户端运行与 GDPR 隐私认证',
        '4列结构化导航网格，涵盖核心功能、20+ 券商导出、实用资源以及隐私条款',
        '大气质感的 Celex Strategy 衬线艺术水印与平滑返回顶部快捷功能',
      ],
    },
  },
  {
    version: 'v32',
    date: '2026-09-13',
    changes: {
      de: [
        'UI-Feinschliff: Button-Textumbrüche und Überläufe in Einstellungs-Segmenten und Filter-Chips vollständig behoben',
        'Mobile Optimierungen: Akkordeon-Aufklappung bei Holdings-Karten repariert & Layout-Überlauf in Tabellen behoben',
        'Vollständige Lokalisierung: Einstellungen, Tastenkürzel, Changelog-Modal und Navigationsleiste auf Deutsch, Englisch und Chinesisch synchronisiert',
        'Erweiterter Datenschutz: Tooltip-Werte im Dividendenkalender werden im Privacy Mode zuverlässig maskiert',
      ],
      en: [
        'UI Polish: Completely resolved button text wrapping and clipping in segmented controls and filter chips',
        'Mobile optimizations: Fixed accordion expansion on holding cards & resolved table layout overflows',
        'Complete localization: Synchronized Settings, Shortcuts dialog, Changelog modal, and Navigation in German, English, and Chinese',
        'Enhanced privacy: Tooltip amounts in the dividend calendar are now properly masked in Privacy Mode',
      ],
      zh: [
        'UI精细优化：彻底解决设置分段控件与过滤标签中的文字折行与边框溢出问题',
        '移动端优化：修复持仓卡片折叠展开交互并解决表格水平溢出问题',
        '多语言全面同步：完善设置、快捷键、更新日志及侧边栏的德/英/中三语本地化支持',
        '隐私保护增强：在隐私模式下严格遮蔽分红日历提示框中的具体金额',
      ],
    },
  },
  {
    version: 'v31',
    date: '2026-09-13',
    changes: {
      de: [
        'Vollständige SEO- & Metadaten-Optimierung mit dynamischer URL- und Titel-Synchronisierung für alle Bereiche',
        'Erweitertes Schema.org JSON-LD (Organisation, WebSite, Breadcrumbs, Hauptnavigation & FAQ)',
        'Umfassende Sitemap-, Robots.txt- und LLMs-Dokumentation für Suchmaschinen und KI-Agenten',
      ],
      en: [
        'Complete SEO & metadata optimization with dynamic URL and title synchronization for all screens',
        'Enhanced Schema.org JSON-LD structured data (Organization, WebSite, Breadcrumbs, Navigation & FAQ)',
        'Comprehensive Sitemap, Robots.txt, and LLMs documentation for search engines and AI agents',
      ],
      zh: [
        '全面的 SEO 与元数据优化，支持所有功能页面的动态 URL 与标题同步',
        '升级 Schema.org JSON-LD 结构化数据（机构、站点、面包屑、导航与 FAQ）',
        '完善针对搜索引擎与 AI 代理的 Sitemap、Robots.txt 与 LLMs 规范文档',
      ],
    },
  },
  {
    version: 'v30',
    date: '2026-08-16',
    changes: {
      de: [
        'Neuer Apple-Style Initial Lade-Bildschirm (Splash Screen) beim Öffnen der Website',
        'Leuchtendes Celex-Emblem & Apple Activity Indicator vor dem Rendern',
        'Seidenweicher Scale- & Blur-Fadeout beim Laden der Anwendung',
      ],
      en: [
        'New Apple-style initial loading splash screen when opening the website',
        'Glowing Celex emblem & Apple Activity Indicator pre-render state',
        'Smooth scale & blur fadeout transition into the application',
      ],
      zh: [
        '全新 Apple 风格网站初始加载屏 (Splash Screen)',
        '渲染前的发光 Celex 标志与 Apple Activity Indicator',
        '进入应用时平滑的缩放与模糊淡出过渡效果',
      ],
    },
  },
  {
    version: 'v29',
    date: '2026-08-16',
    changes: {
      de: [
        'Neue Apple-Style Aktivitäts-Ladeanimation (8-Blade Activity Indicator)',
        'Elegante Ladeanzeigen in Statusleiste, Dividenden, News & Allokation',
        'Seidenweiche Übergänge und Frostglas-Optik bei der Datensynchronisierung',
      ],
      en: [
        'New Apple-style Activity Indicator animation (8-blade radial spinner)',
        'Elegant loading states in Status Bar, Dividends, News & Allocation screens',
        'Smooth transitions and frosted glass aesthetics during data sync',
      ],
      zh: [
        '全新 Apple 风格活动加载动画 (8 刃径向旋转指示器)',
        '状态栏、股息、新闻及资产配置页面优雅的加载状态',
        '数据同步期间极其顺滑的过渡与磨砂玻璃视觉体验',
      ],
    },
  },
  {
    version: 'v28',
    date: '2026-08-16',
    changes: {
      de: [
        'Vollständige Überarbeitung des Designs für Tastenkürzel- & Changelog-Dialoge im Celex DS-v1 Stil',
        'Kategorisierte KBD-Tastaturbadges im Shortcuts-Dialog',
        'Perfekt abgestimmte Karten- & Timeline-Ästhetik für das Änderungsprotokoll',
      ],
      en: [
        'Complete design alignment for Shortcuts and Changelog dialogs in Celex DS-v1 style',
        'Categorized KBD key badges in Shortcuts dialog',
        'Harmonized card and timeline aesthetics for the Changelog modal',
      ],
      zh: [
        '全面优化快捷键与更新日志对话框样式，完美融入 Celex DS-v1 设计语言',
        '快捷键对话框新增分类卡片与 KBD 键盘按键标识',
        '统一更新日志的卡片与时间轴设计风格',
      ],
    },
  },
  {
    version: 'v27',
    date: '2026-08-16',
    changes: {
      de: [
        'Vollständige Überarbeitung des Änderungsprotokolls (Changelog) als moderne Zeitleiste (Timeline)',
        'Hervorhebung der neuesten Version mit Live-Indikator',
        'Integrierte Suchleiste zum schnellen Durchsuchen historischer Updates',
        'Einklappbares Archiv für ältere Release-Notizen',
      ],
      en: [
        'Complete redesign of the Changelog modal as a modern visual timeline',
        'Highlighted current version badge with live indicator',
        'Integrated search bar to filter historic updates',
        'Collapsible archive for older release notes',
      ],
      zh: [
        '全面优化更新日志页面，升级为现代化的时间轴视图',
        '高亮显示当前最新版本标识及实时指示器',
        '新增内置搜索栏，快速筛选历史更新内容',
        '支持可折叠的归档历史版本列表',
      ],
    },
  },
  {
    version: 'v26',
    date: '2026-08-16',
    changes: {
      de: [
        'Globales Befehlsmenü / Command Palette (Cmd + K / Ctrl + K)',
        'Asset-Klassen Badges ([Aktie], [ETF]) in der Positionstabelle & Cards',
        'Relativer Live-Zeitstempel (z.B. "14:32 (vor 12s)") in der Statusleiste',
        'Interaktive Legenden-Filterung auf dem Allokations-Bildschirm',
      ],
      en: [
        'Global Command Palette (Cmd + K / Ctrl + K)',
        'Asset class badges ([Stock], [ETF]) in Positions table & cards',
        'Relative live price timestamp (e.g. "14:32 (12s ago)") in status bar',
        'Interactive legend filtering on Allocation screen',
      ],
      zh: [
        '全局命令面板 (Cmd + K / Ctrl + K)',
        '持仓列表与卡片增加资产类别标识 ([股票], [ETF])',
        '状态栏新增相对实时价格时间戳 (例如 "14:32 (12秒前)")',
        '资产配置页面支持点击图例筛选持仓',
      ],
    },
  },
  {
    version: 'v25',
    date: '2026-08-16',
    changes: {
      de: [
        'Globales Drag & Drop für CSV-Uploads auf jedem Bildschirm',
        'Schnell-Filterchips in den Positionen (Alle, Im Plus, Im Minus, Aktien, ETFs)',
        'Interaktive Monatsaufschlüsselung der Dividenden per Klick auf die Balken',
        'Neuer Tastenkürzel-Button [ ? Kürzel ] in der Statusleiste',
        'Portfolio CSV-Export & Backup in Positionen und Einstellungen',
        'Sanfter Toast-Hinweis mit Direkt-Demo-Button beim Klick auf gesperrte Reiter',
      ],
      en: [
        'Global Drag & Drop for CSV uploads anywhere on the app',
        'Quick filter chips in Positions (All, In Gain, In Loss, Stocks, ETFs)',
        'Interactive monthly dividend breakdown by clicking chart bars',
        'New shortcuts button [ ? Shortcuts ] in status bar',
        'Portfolio CSV export & backup in Positions and Settings',
        'Smooth guidance toast with Demo Load button when clicking locked tabs',
      ],
      zh: [
        '支持在任意页面进行全局 CSV 拖放上传',
        '持仓页面新增快速筛选标签（全部、盈利、亏损、股票、ETF）',
        '点击股息图表柱状图可查看月度详细派息清单',
        '状态栏新增 [ ? 快捷键 ] 按钮',
        '持仓与设置中增加投资组合 CSV 导出与备份功能',
        '点击锁定页面时提供带有一键加载演示数据按钮的温馨提示',
      ],
    },
  },
  {
    version: 'v24',
    date: '2026-08-16',
    changes: {
      de: [
        'Broker-Logos in der Anleitung werden jetzt über den Google Favicon Dienst geladen',
      ],
      en: [
        'Broker icons in the setup guide are now fetched via Google Favicons API',
      ],
      zh: [
        '指南中的券商图标现已通过 Google Favicon 服务加载',
      ],
    },
  },
  {
    version: 'v23',
    date: '2026-08-16',
    changes: {
      de: [
        'Echte Vektor-Markenicons für alle Broker in der Anleitung integriert (lokal & datenschutzkonform)',
      ],
      en: [
        'Integrated authentic vector SVG brand icons for all brokers in the setup guide (local & privacy-friendly)',
      ],
      zh: [
        '在指南中为所有券商集成了正版矢量 SVG 品牌图标（本地加载，保护隐私）',
      ],
    },
  },
  {
    version: 'v22',
    date: '2026-08-16',
    changes: {
      de: [
        'Korrektur der GBP/GBp-Währungsumrechnung in Kursen und Performance-Charts',
        'Behebung des 4-fach-Multiplikationsfehlers in den monatlichen Dividenden-Projektionen',
        'Korrektur des Proxy-Endpunkts für Yahoo-Finance-Sektordaten (CORS-Fix)',
        'Behebung der Doppelzählung bei Sektorallokationen gleicher Wertpapiere',
        'Exakte mathematische Formel für Tagesveränderungen in Euro korrigiert',
        'Freie Komma- und Dezimaleingabe im Simulationsrechner ermöglicht',
      ],
      en: [
        'Fixed inverted GBP/GBp currency conversion math in price feeds and performance charts',
        'Fixed 4x multiplication bug in monthly projected dividend distribution',
        'Fixed CORS proxy endpoint for Yahoo Finance sector data fetching',
        'Fixed double-counting bug in sector allocation when multiple holdings share a symbol',
        'Corrected daily portfolio change EUR math formula',
        'Fixed decimal input locking in the portfolio simulation controls',
      ],
      zh: [
        '修复 GBP/GBp 汇率转换计算错误及收益图表中的货币转换',
        '修复月度股息预测中的 4 倍重复计算问题',
        '修复 Yahoo Finance 行业数据的 CORS 代理端点',
        '修复包含重复股票代码时的行业配置双重计数问题',
        '修正持仓日涨跌额（欧元）的精确计算公式',
        '修复模拟计算器中无法自由输入小数的问题',
      ],
    },
  },
  {
    version: 'v21',
    date: '2026-08-16',
    changes: {
      de: [
        'Nutzungsbedingungen (Terms of Service) in der Statusleiste und den Einstellungen hinzugefügt',
      ],
      en: [
        'Added Terms of Service link and modal to status bar and settings drawer',
      ],
      zh: [
        '在状态栏和设置面板中新增服务条款（Terms of Service）',
      ],
    },
  },
  {
    version: 'v20',
    date: '2026-08-16',
    changes: {
      de: [
        'Komplettes Redesign: dichtes Terminal-Layout mit Sidebar, dauerhafter Kennzahlenleiste und Statusleiste',
        'Positionen sind jetzt ein eigener Bildschirm mit sortierbaren Spalten, Suche und Summenzeile',
        'Umschaltbare Anzeigedichte (komfortabel/kompakt) und Tastenkürzel 1–7, p, d, r, ?',
        'Sektoren und Regionen als sortierte Balken statt Donut — deutlich besser ablesbar',
        'Schriften werden selbst ausgeliefert, Broker-Logos lokal gezeichnet: keine Anfragen mehr an Google',
        'Kursänderung von exakt 0,00 wird nicht länger grün dargestellt',
        'Heller Modus entfernt; Einstellungen werden automatisch übernommen',
      ],
      en: [
        'Complete redesign: dense terminal layout with a sidebar, a persistent KPI bar and a status bar',
        'Positions is now its own screen with sortable columns, search and a totals row',
        'Switchable display density (comfortable/compact) and keyboard shortcuts 1–7, p, d, r, ?',
        'Sectors and regions render as sorted bars instead of donuts — far easier to read',
        'Fonts are self-hosted and broker logos drawn locally: no more requests to Google',
        'A price change of exactly 0.00 no longer renders green',
        'Light mode removed; existing settings are migrated automatically',
      ],
      zh: [
        '全面重新设计：密集终端布局，含侧边栏、常驻指标栏和状态栏',
        '“持仓”成为独立页面，支持列排序、搜索与合计行',
        '可切换显示密度（舒适/紧凑），并支持快捷键 1–7、p、d、r、?',
        '行业与地区改用排序条形图替代环形图，更易读',
        '字体自托管、券商图标本地绘制：不再向 Google 发送请求',
        '涨跌幅恰好为 0.00 时不再显示为绿色',
        '移除浅色模式；原有设置会自动迁移',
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
