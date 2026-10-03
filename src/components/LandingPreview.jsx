import { Component, lazy, Suspense, useContext, useId, useRef, useState } from 'react';
import { ArrowUpRight, Box, ChartNoAxesCombined } from 'lucide-react';
import { Button } from '@heroui/react';
import { LangCtx, useLang } from '../context/LangCtx';
import { gsap, useGSAP } from '../lib/gsap';
import { dirClass } from '../lib/portfolio';

const PortfolioSpace = lazy(() => import('../ui/PortfolioSpace'));

// Illustrative data only: never read or write the visitor's portfolio.
const SERIES = {
  month: [118200, 119800, 119100, 120400, 118900, 120100, 121300, 120700, 122800, 122000, 123400, 124680],
  year: [100000, 103500, 101000, 108200, 105600, 110400, 108900, 115600, 113800, 119200, 117400, 124680],
  all: [80000, 85600, 81900, 90700, 88400, 98400, 94300, 103400, 99100, 111800, 108200, 124680],
};

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function LandingPreview({ onLoadDemo }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const [period, setPeriod] = useState('year');
  const [index, setIndex] = useState(11);
  const [spatial, setSpatial] = useState(false);
  const root = useRef(null);
  const labelId = useId();
  const hintId = useId();
  const values = SERIES[period];
  const low = Math.min(...values) - 3500;
  const high = Math.max(...values) + 3500;
  const points = values.map((value, i) => [20 + i * 40, 186 - (value - low) / (high - low) * 150]);
  const path = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const [x, y] = points[index];
  const locale = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' }[lang] || 'de-DE';
  const number = value => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
  const change = (values[index] / values[0] - 1) * 100;
  const percent = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(change);

  useGSAP(() => {
    gsap.fromTo('.landing-preview__trace', { opacity: 0.25 }, { opacity: 1, duration: 0.35 });
  }, { scope: root, dependencies: [period, spatial] });

  const inspectPointer = event => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const scale = Math.min(bounds.width / 480, bounds.height / 220);
    const chartX = (event.clientX - bounds.left - (bounds.width - 480 * scale) / 2) / scale;
    setIndex(Math.max(0, Math.min(11, Math.round((chartX - 20) / 40))));
  };

  return (
    <section className="landing-preview" aria-labelledby={labelId} ref={root}>
      <div className="landing-preview__topline">
        <span id={labelId}>{t('landing_preview')}</span>
        <span className="landing-preview__sample">{t('landing_sample')}</span>
      </div>
      <div className="landing-preview__balance">
        <span className="landing-label">{t('portfolio_value')}</span>
        <div className="landing-preview__value" data-private>{number(values[index])}<small> EUR</small></div>
        <span className={`landing-preview__return ${dirClass(change)}`} data-private>{change > 0 ? '↗ +' : ''}{percent} % <span>{t('landing_period_return')}</span></span>
      </div>
      <div className="landing-preview__toolbar">
        <div className="landing-preview__periods" role="group" aria-label={t('landing_period')}>
          {Object.keys(SERIES).map(key => (
            <button key={key} type="button" aria-pressed={key === period} onClick={() => { setPeriod(key); setIndex(11); }}>
              {t(`landing_${key}`)}
            </button>
          ))}
        </div>
        <button type="button" className="landing-preview__dimension" aria-pressed={spatial} onClick={() => setSpatial(value => !value)}>
          {spatial ? <ChartNoAxesCombined size={14} /> : <Box size={14} />}
          {t('landing_space')}
        </button>
      </div>
      <div className="landing-preview__chart">
        {spatial ? (
          <SceneBoundary fallback={<p className="landing-preview__fallback">{t('landing_3d_fallback')}</p>}>
            <Suspense fallback={<p className="landing-preview__fallback">{t('loading')}</p>}>
              <PortfolioSpace values={values} fallback={t('landing_3d_fallback')} />
            </Suspense>
          </SceneBoundary>
        ) : (
          <svg viewBox="0 0 480 220" aria-hidden="true" onPointerMove={inspectPointer}>
            {[36, 86, 136, 186].map(row => <path key={row} d={`M20 ${row}H460`} className="landing-preview__grid" />)}
            <path d={`${path}L460,186H20Z`} className="landing-preview__area" />
            <path d={path} className="landing-preview__trace" />
            <path d={`M${x} 24V196`} className="landing-preview__crosshair" />
            <circle cx={x} cy={y} r="5" className="landing-preview__point" />
          </svg>
        )}
      </div>
      <div className="landing-preview__scrubber">
        <label htmlFor={`${labelId}-range`}>{t('landing_explore')}</label>
        <span data-private>{String(index + 1).padStart(2, '0')} / 12</span>
        <input id={`${labelId}-range`} type="range" min="0" max="11" value={index}
          aria-valuetext={`${index + 1} / 12: ${number(values[index])} EUR`}
          aria-describedby={hintId} onChange={event => setIndex(Number(event.target.value))} />
      </div>
      <p id={hintId} className="landing-preview__hint">{t('landing_chart_hint')}</p>
      <div className="landing-preview__bottom">
        <span>{t('landing_no_account')}</span>
        <Button variant="ghost" onPress={() => onLoadDemo()}>{t('landing_open_terminal')}<ArrowUpRight size={15} /></Button>
      </div>
    </section>
  );
}
