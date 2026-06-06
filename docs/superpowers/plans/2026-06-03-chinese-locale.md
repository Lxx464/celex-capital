# Chinese Locale Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Simplified Chinese (zh) as a third language option alongside German and English.

**Architecture:** Add a `zh` translation block to `translations.js` with all keys, add `lang_zh` label to `de`/`en` blocks, and add a third button to the language segmented control in `SettingsPanel.jsx`. No new files, no schema changes.

**Tech Stack:** React 18, plain JavaScript, single global `style.css`, Docker multi-stage build.

> Note: This codebase has no automated test suite. Verification is done via `npm run dev` and visual inspection.

---

### Task 1: Add `lang_zh` label key to existing locales

**Files:**
- Modify: `src/lib/translations.js`

- [ ] **Step 1: Add `lang_zh` to the `de` block**

In `src/lib/translations.js`, find line 34:
```js
lang_label: 'Sprache', lang_de: 'Deutsch', lang_en: 'English',
```
Replace with:
```js
lang_label: 'Sprache', lang_de: 'Deutsch', lang_en: 'English', lang_zh: '中文',
```

- [ ] **Step 2: Add `lang_zh` to the `en` block**

Find line 174:
```js
lang_label: 'Language', lang_de: 'Deutsch', lang_en: 'English',
```
Replace with:
```js
lang_label: 'Language', lang_de: 'Deutsch', lang_en: 'English', lang_zh: '中文',
```

---

### Task 2: Add full `zh` translation block

**Files:**
- Modify: `src/lib/translations.js`

- [ ] **Step 1: Insert the `zh` block before the closing `};` of `TRANSLATIONS`**

Find line 282 (the closing `},` of the `en` block, before `};`):
```js
  },
};
```
Replace with:
```js
  },
  zh: {
    app_name: '投资组合追踪器', update_csv: '↑ CSV', settings: '设置',
    tab_portfolio: '投资组合', tab_analyse: '分析', tab_div: '股息', tab_news: '新闻',
    markets: '市场', loading: '加载中…', offline: '离线', live_60s: '实时 · 60秒',
    portfolio_value: '投资组合价值', total_gain: '总收益', total_return: '总回报率',
    positions: '持仓', sort_value: '价值', sort_return: '回报率 %', sort_gain: '收益',
    updating: '更新中…', csv_snapshot: 'CSV 快照', refresh: '↻ 刷新',
    drop_title: '将投资组合CSV拖放到此处', drop_hint: '或点击浏览',
    drop_sub: '支持20+经纪商：zero、Scalable、Trade Republic、Flatex、DKB、ING、Robinhood、Fidelity、Schwab…',
    pull: '下拉刷新', release: '松开以刷新',
    qty: '数量', buy_price: '买入价', live_price_lbl: '实时价格', csv_price_lbl: 'CSV价格',
    invested: '已投资', gain_loss: '盈亏', via_live: '实时来源', clear_btn: '清除全部',
    csv_synced: 'CSV', r_north_america: '北美', r_europe_dev: '欧洲发达',
    r_japan: '日本', r_uk: '英国', r_asia_dev: '亚洲发达',
    r_emerging: '新兴市场', r_others: '其他', r_etf: 'ETF（全球）', r_stocks: '股票',
    history: '📈 历史', insights: '🔍 洞察', asset_alloc: '资产配置',
    view_details: '查看详情',
    type: '类型',
    deep_dive: '深度分析',
    industries: '行业',
    sectors: '板块', regions: '地区', alloc_lbl: '配置', sector_lbl: '板块',
    region_lbl: '地区', reload_sectors: '↻ 重新加载板块数据',
    no_sector_data: '暂无数据 — 投资组合标签 → ↻ 刷新',
    sector_note: '板块和地区数据来自Yahoo Finance，ETF按注册国分类。',
    chart_loading: '图表加载中…', chart_no_data: '无历史数据 — 下次刷新时获取。',
    coverage: '覆盖率', total_div: '总股息', monthly_avg: '月均',
    per_year: '€/年', per_month: '€/月', yield_lbl: '收益率', per_share: '€/股',
    div_loading: '股息加载中…', div_nodata: '无股息数据 — 请先在投资组合标签中刷新',
    news_loading: '新闻加载中…', news_nodata: '无新闻 — 请先在投资组合标签中刷新',
    ago_min: '{n}分钟前', ago_hr: '{n}小时前', ago_days: '{n}天前',
    auto_refresh: '自动刷新', s_off: '关', default_sort: '默认排序',
    ticker_bar: '行情栏', theme: '主题', dark: '🌙 深色', light: '☀ 浅色', auto: '🌓 系统',
    lang_label: '语言', lang_de: 'Deutsch', lang_en: 'English', lang_zh: '中文',
    currency_label: '显示货币',
    isin_cache: 'ISIN符号缓存', isin_cache_hint: '下次刷新时强制重新查询Yahoo',
    clear_cache: '清除', delete_portfolio: '删除投资组合',
    delete_portfolio_hint: '所有数据、CSV和价格将被删除', delete_btn: '删除',
    guide_btn: '导入指南', guide_title: '导出指南',
    guide_tab_de: '🇩🇪 德国', guide_tab_us: '🇺🇸 美国', guide_format_lbl: 'CSV:',
    guide_note_usd: '价格以美元计 — 自动换算为欧元。',
    div_empty: '无股息数据 — 请先在投资组合标签中刷新', total_div_lbl: '总股息',
    monthly_lbl: '月均', per_share_lbl: '€/股', per_year_lbl: '€/年', per_month_lbl: '€/月',
    no_data_hint: '暂无数据，请先在投资组合标签中点击 ↻ 刷新。',
    sec_note: '板块和地区数据：Yahoo Finance + 名称分类，ETF按注册国。',
    reload_sec: '↻ 重新加载板块数据', news_empty: '无新闻 — 请先在投资组合标签中刷新',
    chart_empty: '无历史数据 — 下次刷新时获取',
    perf_title: '投资组合历史', tab_history: '📈 历史', tab_insights: '🔍 洞察',
    nav_portfolio: '投资组合', nav_analyse: '分析', nav_div: '股息', nav_news: '新闻',
    upload_title: '将投资组合CSV拖放到此处', upload_or: '或点击浏览',
    footer_clear: '清除全部', type_etf: 'ETF', type_aktie: '股票',
    asset_etf: 'ETF', asset_stock: '股票', asset_crypto: '加密货币',
    market_watch: '市场观察', overview: '概览', portfolios: '投资组合',
    settings_nav: '设置', profile: '个人资料', portfolio_manager: '投资组合管理',
    all_positions: '全部持仓', search_hint: '搜索持仓、代码、名称…',
    gesamtportfolio: '总投资组合', total_wert: '总价值', daychange: '当日涨跌',
    datenimport: '数据导入 & CSV上传', col_pnl_day: '日盈亏', col_pnl_total: '总盈亏',

    import_csv: '导入投资组合CSV',
    supported_brokers: '支持：',
    drop_hint_long: '拖放文件至此或点击浏览',
    view_guide: '查看导入指南 →',
    syncing_data: '正在同步市场数据…',
    live_terminal: '实时终端 · 最后更新：{time}',
    establishing_conn: '正在建立连接…',
    net_value: '投资组合净值',
    unrealized_pnl: '未实现盈亏',
    day_change: '24小时涨跌',
    port_mgmt: '投资组合管理',
    perf_velocity: '业绩速度',
    system_data: '系统数据',
    update_dataset: '更新数据集',
    overwrite_hint: '用新CSV覆盖',
    flush_data: '清空所有数据',
    appearance: '外观',
    delete_data_btn: '删除数据',
    delete_data_hint: '永久清除所有持仓数据',
    col_pos: '持仓 / ISIN',
    col_symbol: '代码',
    col_qty: '数量',
    col_value: '总价值',
    col_day_change: '24小时涨跌',
    module_updating: '模块更新中…',
    bestaende: '持仓',
    total_assets: '总资产',
    allocation_suffix: '配置',
    broker_list: 'Scalable、Trade Republic、Consorsbank、ING等。',
    demo_load: '体验演示',
    demo_hint: '探索示例投资组合 — 无需自有数据',
    demo_banner: '演示模式 · 示例数据 · 未保存',
    demo_exit: '退出演示',
    demo_exit_hint: '← 导入自己的CSV',
    faq_title: '常见问题',
    faq_q1: '我的数据存储在哪里？',
    faq_a1: '100%本地存储在您的设备上。Celex Strategy没有服务器数据库，无需登录。所有数据安全保存在浏览器本地存储（LocalStorage）中。',
    faq_q2: '价格如何更新？',
    faq_a2: '应用通过直接连接Yahoo Finance API在后台实时同步市场价格，无中间服务器。',
    faq_q3: '平台收费吗？',
    faq_a3: '不收费。Celex Strategy完全免费、开放且无广告，无订阅费用，不变现数据。',
    faq_q4: '隐私模式有什么作用？',
    faq_a4: '点击眼睛图标可立即模糊仪表板上的所有绝对金额，保护您在公共场合或截图时的隐私。',
    sync_lbl: '同步',
    privacy_policy: '隐私政策',
    terms_of_service: '服务条款',
    docs: '文档',
    annual_dividends: '年度股息',
    avg_yield: '平均收益率',
    next_payout: '下次派息',
    month_jan: '1月', month_feb: '2月', month_mar: '3月', month_apr: '4月', month_may: '5月', month_jun: '6月',
    month_jul: '7月', month_aug: '8月', month_sep: '9月', month_oct: '10月', month_nov: '11月', month_dec: '12月',
    freq_quarterly: '季度', freq_annual: '年度', freq_monthly: '月度', freq_semi: '半年度',
    col_ex_date: '除息日', col_freq: '频率', col_amount: '金额',
    trending_news: '热门新闻',
    macro_updates: '宏观动态',
    market_headlines: '市场头条',
    news_feed_title: '最新新闻',
    read_more: '阅读更多',
    privacy_s1_h: '1. 数据控制者',
    privacy_s1_p: 'celexstrategy.com的数据控制者为Celex Strategy。联系方式：mielis160@gmail.com。本隐私政策依据GDPR告知您在使用本应用时所处理的数据。',
    privacy_s2_h: '2. 本地数据存储',
    privacy_s2_p: '您导入的投资组合CSV文件、交易记录和金融数据仅存储在浏览器本地存储（localStorage / IndexedDB）中。任何投资组合数据均不会被传输、上传或存储在服务器端。您可随时通过应用设置中的"删除数据"永久删除所有本地数据。',
    privacy_s3_h: '3. 通过Yahoo Finance获取市场数据',
    privacy_s3_p: '为显示实时价格、股息数据和新闻，匿名化的股票代码和ISIN通过服务器端代理转发至Yahoo Finance API。不传输任何个人身份信息。Yahoo Finance受其自身隐私政策约束（finance.yahoo.com）。',
    privacy_s4_h: '4. 分析服务（Umami）',
    privacy_s4_p: '我们使用Umami Analytics进行匿名使用统计。Umami不设置Cookie，不收集IP地址，不存储个人数据。仅记录汇总的、不可追溯的指标，如页面浏览量和设备类别。Umami完全符合GDPR要求。',
    privacy_s5_h: '5. 托管与CDN（Cloudflare）',
    privacy_s5_p: '本网站通过Cloudflare提供服务。Cloudflare临时处理连接数据（IP地址、请求URL、时间戳），用于DDoS防护、性能优化和TLS终止。详见cloudflare.com/privacypolicy。',
    privacy_s6_h: '6. 您的权利（GDPR）',
    privacy_s6_p: '您享有访问权（第15条）、更正权（第16条）、删除权（第17条）、限制处理权（第18条）、数据可携权（第20条）和反对权（第21条）。由于投资组合数据仅存储在您的设备上，您可随时自行删除。如需其他帮助，请联系：mielis160@gmail.com。',
    privacy_s7_h: '7. 本政策的变更',
    privacy_s7_p: '我们保留因技术或法律变更而更新本隐私政策的权利。最新版本始终可在celexstrategy.com查阅。最后更新：2026年5月。',
    terms_h: '1. 通用使用条款',
    terms_p: 'Celex Tracker是一款面向18岁及以上用户的免费个人投资组合管理工具，无需注册。我们保留随时修改、限制或终止服务的权利。',
    terms_s2_h: '2. 非投资建议',
    terms_s2_p: 'celexstrategy.com上显示的所有数据、价格、股息信息和分析仅供参考。本平台上的任何内容均不构成投资建议、推荐或买卖证券的邀请。所有投资决策完全由您自行做出，风险自担。',
    terms_s3_h: '3. 免责声明',
    terms_s3_p: '价格、股息和新闻数据来源于公共API（Yahoo Finance），可能不完整、延迟或不准确。我们不对所显示信息的准确性、完整性或时效性作出任何保证，亦不对因使用这些数据而产生的损失承担任何责任。',
    terms_s4_h: '4. 条款修订',
    terms_s4_p: '本服务条款可能随时更新，恕不另行通知。最新版本可在celexstrategy.com查阅。最后更新：2026年5月。',
  },
};
```

---

### Task 3: Add Chinese button to SettingsPanel

**Files:**
- Modify: `src/components/SettingsPanel.jsx`

- [ ] **Step 1: Add the third language button**

Find the language segmented control (around line 22–35). It currently looks like:
```jsx
<div className="segmented-control">
  <button
    className={`segmented-btn${settings.lang==='de'?' segmented-btn--active':''}`}
    onClick={() => set('lang','de')}
  >
    {t('lang_de')}
  </button>
  <button
    className={`segmented-btn${settings.lang==='en'?' segmented-btn--active':''}`}
    onClick={() => set('lang','en')}
  >
    {t('lang_en')}
  </button>
</div>
```

Replace with:
```jsx
<div className="segmented-control">
  <button
    className={`segmented-btn${settings.lang==='de'?' segmented-btn--active':''}`}
    onClick={() => set('lang','de')}
  >
    {t('lang_de')}
  </button>
  <button
    className={`segmented-btn${settings.lang==='en'?' segmented-btn--active':''}`}
    onClick={() => set('lang','en')}
  >
    {t('lang_en')}
  </button>
  <button
    className={`segmented-btn${settings.lang==='zh'?' segmented-btn--active':''}`}
    onClick={() => set('lang','zh')}
  >
    {t('lang_zh')}
  </button>
</div>
```

---

### Task 4: Build and deploy

- [ ] **Step 1: Build the Docker image**

```bash
docker build -t celex-release:v61 .
```

Expected: `Successfully tagged celex-release:v61`

- [ ] **Step 2: Deploy**

```bash
docker stop celex-release && docker rm celex-release
docker run -d --name celex-release \
  --network sunshineelaskreativwelt_sunshineelas-network \
  celex-release:v61
```

- [ ] **Step 3: Verify**

Open https://celexstrategy.com, open Settings, confirm a third button `中文` appears in the language row. Click it — all UI strings should switch to Chinese.
