import { useContext } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { LangCtx, useLang } from '../context/LangCtx';
import { DEMO_HOLDINGS, DEMO_DIVIDENDS } from '../data/demoData';
import { dirClass } from '../lib/portfolio';

/**
 * Start-page tour: three screens a visitor gets, each drawn from the demo
 * portfolio and opening that screen of the demo. Sample data only — it never
 * reads the visitor's own holdings.
 */
const LOCALE = { de: 'de-DE', en: 'en-US', zh: 'zh-CN' };
const PAYMENTS = { freq_annual: 1, freq_semi: 2, freq_quarterly: 4, freq_monthly: 12 };

const byValue = [...DEMO_HOLDINGS].sort((a, b) => b.value - a.value);
const total = DEMO_HOLDINGS.reduce((s, h) => s + h.value, 0);

// Top five holdings as shares of the whole; the rest folds into one slice (DS-v2 §2).
const slices = [...byValue.slice(0, 5).map((h, i) => ({ name: h.name, share: h.value / total, color: `var(--cat-${i + 1})` })),
  { name: null, share: byValue.slice(5).reduce((s, h) => s + h.value, 0) / total, color: 'var(--cat-other)' }];

// Expected payouts per month: each holding's last payment month, repeated at its frequency.
const months = Array(12).fill(0);
for (const d of DEMO_DIVIDENDS) {
  const count = PAYMENTS[d.freq] || 1;
  const first = new Date((d.lastDivs?.[0]?.date || 0) * 1000).getUTCMonth();
  for (let k = 0; k < count; k++) months[(first + k * (12 / count)) % 12] += d.annualTotal / count;
}
const peak = Math.max(...months);
const yearly = months.reduce((s, v) => s + v, 0);

export default function LandingTour({ onOpen }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const eur = new Intl.NumberFormat(LOCALE[lang] || 'de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const pct = new Intl.NumberFormat(LOCALE[lang] || 'de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  // DS-v2 deltas: arrow glyph, true minus, thin space before %.
  const delta = v => `${v > 0 ? '↗ +' : v < 0 ? '↘ −' : ''}${pct.format(Math.abs(v))}\u2009%`;
  const monthName = i => new Intl.DateTimeFormat(LOCALE[lang] || 'de-DE', { month: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2026, i, 1));

  const cards = [
    {
      screen: 'positions',
      title: t('tour_positions_title'),
      desc: t('tour_positions_desc'),
      visual: (
        <ul className="tour-card__rows" data-private>
          {byValue.slice(0, 3).map(h => (
            <li key={h.isin}>
              <span className="tour-card__name">{h.name}</span>
              <span className="num">{eur.format(h.value)}</span>
              <span className={`num tour-card__delta ${dirClass(h.gainPct)}`}>{delta(h.gainPct)}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      screen: 'dividends',
      title: t('tour_dividends_title'),
      desc: t('tour_dividends_desc'),
      visual: (
        <div className="tour-card__div" data-private>
          <div className="tour-card__bars" aria-hidden="true">
            {months.map((v, i) => (
              <span key={i} className="tour-card__bar">
                <i style={{ height: `${Math.max(4, (v / peak) * 100)}%` }} />
                <b>{monthName(i)}</b>
              </span>
            ))}
          </div>
          <p className="tour-card__meta"><span>{t('tour_dividends_year')}</span><span className="num">{eur.format(yearly)}</span></p>
        </div>
      ),
    },
    {
      screen: 'allocation',
      title: t('tour_allocation_title'),
      desc: t('tour_allocation_desc'),
      visual: (
        <div className="tour-card__alloc" data-private>
          <div className="tour-card__stack" aria-hidden="true">
            {slices.map((s, i) => <i key={i} style={{ flexGrow: s.share, background: s.color }} />)}
          </div>
          <ul className="tour-card__legend">
            {slices.slice(0, 3).map(s => (
              <li key={s.name}><i style={{ background: s.color }} /><span className="tour-card__name">{s.name}</span><span className="num">{pct.format(s.share * 100)} %</span></li>
            ))}
          </ul>
        </div>
      ),
    },
  ];

  return (
    <div className="landing-tour">
      {cards.map(card => (
        <button key={card.screen} type="button" className="tour-card" onClick={() => onOpen(card.screen)}>
          <span className="tour-card__head">
            <span className="tour-card__label">{t('nav_' + card.screen)}</span>
            <span className="tour-card__sample">{t('landing_sample')}</span>
          </span>
          {card.visual}
          <span className="tour-card__title">{card.title}</span>
          <span className="tour-card__desc">{card.desc}</span>
          <span className="tour-card__cta">{t('tour_open')} <ArrowUpRight size={13} /></span>
        </button>
      ))}
    </div>
  );
}
