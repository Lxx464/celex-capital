import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Play } from 'lucide-react';
import { Button } from '@heroui/react';
import { useLang } from '../../context/LangCtx';
import { DEMO_HOLDINGS } from '../../data/demoData';
import { buildSculpture, largestPillar } from '../../lib/sculpture';
import { renderTier, webglAvailable } from '../../lib/renderTier';
import { fmtEur, fmtPercent } from '../../lib/numfmt';
import { signed, signedPct, direction } from '../../lib/portfolio';
import { useScrollProgress, useReducedMotion, usePageVisible } from '../../hooks/useScrollProgress';
import { useInView } from '../../hooks/useInView';
import SculptureFallback from './SculptureFallback';
import HeroShot from '../landing/HeroShot';
import ProofLine from '../landing/ProofLine';

const PortfolioSculpture = lazy(() => import('./PortfolioSculpture'));

// Phase starts on the scroll progress: overview → perspective → detail → hand-over.
const PHASES = [0.18, 0.55, 0.85];
const ARROW = { up: '↗', down: '↘', flat: '→' };

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Decides once when the 3D chunk may load: at the visitor's first
 *  interaction (pointer, touch, wheel, key) or, on strong devices only
 *  (`delay` set), a short while after the page has loaded, whichever comes
 *  first, and then only when the browser is idle. Phones and weak devices
 *  load it only once the visitor engages, which saves battery and data. Until then the drawn sculpture stands in, so the
 *  headline, buttons and first taps never wait for WebGL. */
function useWarm(delay = 2500) {
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    // No 'scroll': snap rows fire it on layout. Touch and wheel cover scrolling.
    const events = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown'];
    let timer, idleId, done = false;
    const stop = () => {
      events.forEach(e => window.removeEventListener(e, go, true));
      window.removeEventListener('load', onLoad);
      clearTimeout(timer);
    };
    function go(event) {
      // Chrome sends a still pointermove when layout shifts under the cursor.
      if (done || (event?.type === 'pointermove' && !event.movementX && !event.movementY)) return;
      done = true;
      stop();
      const set = () => setWarm(true);
      if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(set, { timeout: 1200 });
      else timer = setTimeout(set, 50);
    }
    function onLoad() { if (delay != null) timer = setTimeout(() => go(), delay); }
    events.forEach(e => window.addEventListener(e, go, { capture: true, passive: true }));
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad);
    return () => { stop(); if (idleId) window.cancelIdleCallback?.(idleId); clearTimeout(timer); };
  }, [delay]);
  return warm;
}

/** True once the scroll position has not changed for `quiet` ms. Used to
 *  swap the drawing for the 3D scene only while nothing moves, so the
 *  switch never happens mid-gesture. */
function useScrollRest(subscribe, progress, quiet = 220) {
  const [rest, setRest] = useState(true);
  useEffect(() => {
    let last = progress.current;
    let timer = 0;
    const off = subscribe(() => {
      if (progress.current === last) return;
      last = progress.current;
      setRest(false);
      clearTimeout(timer);
      timer = setTimeout(() => setRest(true), quiet);
    });
    return () => { off(); clearTimeout(timer); };
  }, [subscribe, progress, quiet]);
  return rest;
}

function shortName(name) {
  return name.replace(/\b(Corporation|Inc\.|SE|ETF)\b/g, '').replace(/\s{2,}/g, ' ').trim();
}

export default function SculptureHero({ onStart, onLoadDemo }) {
  const t = useLang();
  const sculpture = useMemo(() => buildSculpture(DEMO_HOLDINGS), []);
  const largest = useMemo(() => largestPillar(sculpture), [sculpture]);
  const reduced = useReducedMotion();
  const pageVisible = usePageVisible();
  const root = useRef(null);
  const track = useRef(null);
  const stage = useRef(null);
  const tapeRef = useRef(null);
  const { progress, phase, subscribe, notify, viewport } = useScrollProgress(track, stage, PHASES, !reduced);
  const { inView, seen } = useInView(root, '120px 0px');

  // The tier is decided without creating a context (that alone can block
  // the first paint for a few hundred ms); the real WebGL probe runs once,
  // when the scene is about to load.
  const [tier] = useState(() => renderTier({ webgl: typeof window !== 'undefined' && 'WebGLRenderingContext' in window }));
  const warm = useWarm(tier === 'high' ? 300 : null);
  const webglOk = useMemo(() => warm && webglAvailable(), [warm]);
  const [lost, setLost] = useState(false);
  const [ready, setReady] = useState(false);
  const rest = useScrollRest(subscribe, progress);
  const [revealed, setRevealed] = useState(false);
  const [entered, setEntered] = useState(false);
  const onEntered = useCallback(() => setEntered(true), []);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);

  const width = viewport?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const height = viewport?.height ?? (typeof window !== 'undefined' ? window.innerHeight : 800);
  const layout = width < 900 || height > width * 1.15 ? 'stack' : 'side';

  // One mutable object read by the scene every frame; React re-renders the
  // 2D parts only. notify() wakes an on-demand render loop.
  const sceneState = useRef({ selected: null, hovered: null, onSelect: () => {}, onHover: () => {} }).current;
  const select = useCallback(key => setSelected(prev => (key === prev ? null : key)), []);
  sceneState.onSelect = key => (key === null ? setSelected(null) : select(key));
  sceneState.onHover = setHovered;
  useEffect(() => {
    sceneState.selected = selected;
    sceneState.hovered = hovered;
    notify();
  }, [selected, hovered, sceneState, notify]);

  const use3d = tier !== 'none' && !lost && (!warm || webglOk);
  // Latch: once shown, the scene stays (it follows the scroll by itself).
  useEffect(() => { if (ready && rest && entered && !revealed) setRevealed(true); }, [ready, rest, entered, revealed]);
  const show3d = use3d && ready && revealed;
  const load3d = use3d && seen && warm;
  const active = inView && pageVisible;

  const shown = sculpture.pillars.find(p => p.key === (hovered || selected)) || (phase === 2 ? largest : null);
  const label = !shown ? null : shown.key === selected ? t('sculpt_selected') : shown.key === largest.key && !hovered ? t('sculpt_largest') : t(shown.assetClass);

  const onTapeKey = event => {
    const items = [...(tapeRef.current?.querySelectorAll('button') || [])];
    const index = items.indexOf(document.activeElement);
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (move && index >= 0) {
      event.preventDefault();
      items[(index + move + items.length) % items.length].focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      setSelected(null);
    }
  };

  // Stacked layout: the free band between the text and the tape, as shares
  // of the stage height; the camera fits the pillars into it (cameraPath).
  // offsetTop/offsetHeight ignore the copy's fade transform.
  const copyRef = useRef(null), capsRef = useRef(null), tapeWrapRef = useRef(null);
  const [frame, setFrame] = useState(null);
  useLayoutEffect(() => {
    const st = stage.current;
    if (!st || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const h = st.clientHeight, w = st.clientWidth;
      if (!h || !w) return;
      const bottomOf = el => (el && el.offsetHeight ? (el.offsetTop + el.offsetHeight) / h : null);
      const tape = tapeWrapRef.current;
      const bottom = tape && tape.offsetHeight ? tape.offsetTop / h : 1;
      const top0 = bottomOf(copyRef.current) ?? 0.4;
      // The drawing stays out of the text's area (stacked layout): the
      // visual layer is masked above this line, so no plinth edge or
      // pillar runs behind the buttons.
      st.style.setProperty('--copy-end', `${Math.round(top0 * h)}px`);
      const top1 = bottomOf(capsRef.current) ?? top0;
      const next = { aspect: w / h, still: reduced, bands: [[top0, bottom], [top1, bottom]] };
      setFrame(prev => (prev && prev.still === next.still && Math.abs(prev.aspect - next.aspect) < 1e-3
        && prev.bands.every((b, i) => Math.abs(b[0] - next.bands[i][0]) < 0.004 && Math.abs(b[1] - next.bands[i][1]) < 0.004) ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    [st, copyRef.current, capsRef.current, tapeWrapRef.current].forEach(el => el && ro.observe(el));
    return () => ro.disconnect();
  }, [reduced, layout]);
  useEffect(() => { sceneState.frame = frame; notify(); }, [frame, sceneState, notify]);

  const summary = t('sculpt_figure', { n: sculpture.pillars.length, total: fmtEur(sculpture.total) });

  return (
    <section
      ref={root}
      className={`sculpture sculpture--${layout}${reduced ? ' sculpture--still' : ''}`}
      data-phase={reduced ? 0 : phase}
      aria-labelledby="sculpture-title"
      style={{ '--stage-h': `${Math.round(height)}px` }}
    >
      <div ref={track} className="sculpture__track">
        <div ref={stage} className="sculpture__stage">
          <figure className="sculpture__visual" aria-label={summary}>
            <SculptureFallback
              sculpture={sculpture}
              progress={progress}
              subscribe={subscribe}
              layout={layout}
              frame={frame}
              reduced={reduced}
              onEntered={onEntered}
              selected={selected}
              hovered={hovered}
              onSelect={select}
              onHover={setHovered}
              hidden={show3d}
            />
            {load3d && (
              <SceneBoundary onFail={() => setLost(true)}>
                <Suspense fallback={null}>
                  <div className={`sculpture__webgl${show3d ? ' is-ready' : ''}`}>
                    <PortfolioSculpture
                      sculpture={sculpture}
                      progress={progress}
                      subscribe={subscribe}
                      state={sceneState}
                      tier={tier}
                      reduced={reduced}
                      layout={layout}
                      active={active}
                      onReady={() => setReady(true)}
                      onContextLost={() => { setLost(true); setReady(false); setRevealed(false); }}
                    />
                  </div>
                </Suspense>
              </SceneBoundary>
            )}
          </figure>

          {/* v129: the product itself first; the sculpture steps back until the scroll story starts. */}
          <HeroShot />

          <div ref={copyRef} className="sculpture__copy" inert={!reduced && phase > 0}>
            <p className="sculpture__eyebrow"><span className="sculpture__dot" />{t('landing_eyebrow')}</p>
            <h1 id="sculpture-title" className="sculpture__title">
              {t('hero_title')} <em>{t('hero_title_em')}</em>
            </h1>
            <p className="sculpture__sub">{t('hero_sub')}</p>
            <div className="sculpture__actions">
              <Button variant="primary" size="lg" onPress={() => onLoadDemo()}>
                <Play size={14} strokeWidth={2} />
                <span>{t('demo_load')}</span>
              </Button>
              <Button variant="secondary" size="lg" onPress={onStart}>
                <ArrowDown size={14} strokeWidth={2} />
                <span>{t('landing_start')}</span>
              </Button>
            </div>
            <ProofLine />
            {/* Reduced motion: no captions, so the legend joins the intro
                (one grid cell; a second element there would overlap it). */}
            {reduced && <div className="sculpture__still-legend"><Legend t={t} /></div>}
          </div>

          {!reduced && (
            <div ref={capsRef} className="sculpture__captions" aria-live="polite">
              <div className="sculpture__caption" data-step="1" hidden={phase !== 1}>
                <p className="sculpture__step">01 · {t('sculpt_p2_kicker')}</p>
                <h2>{t('sculpt_p2_title')}</h2>
                <p>{t('sculpt_p2_text')}</p>
                <Legend t={t} />
              </div>
              <div className="sculpture__caption" data-step="2" hidden={phase !== 2}>
                <p className="sculpture__step">02 · {t('sculpt_p3_kicker')}</p>
                <h2>{t('sculpt_p3_title')}</h2>
                <p>{t('sculpt_p3_text')}</p>
              </div>
              <div className="sculpture__caption" data-step="3" hidden={phase !== 3}>
                <p className="sculpture__step">03 · {t('sculpt_p4_kicker')}</p>
                <h2>{t('sculpt_p4_title')}</h2>
                <p>{t('sculpt_p4_text')}</p>
                <div className="sculpture__actions">
                  <Button variant="primary" onPress={() => onLoadDemo()}>{t('demo_load')} <ArrowUpRight size={14} /></Button>
                  <Button variant="ghost" onPress={onStart}>{t('landing_start')}</Button>
                </div>
              </div>
            </div>
          )}

          <aside className={`sculpture__card${shown ? ' is-on' : ''}`} aria-live="polite" aria-label={t('sculpt_card')}>
            {shown && (
              <>
                <p className="sculpture__card-kicker">{label}<span>{t('landing_sample')}</span></p>
                <p className="sculpture__card-name">{shown.name}</p>
                <dl>
                  <div><dt>{t('weight')}</dt><dd className="num">{fmtPercent(shown.weight, 1)}</dd></div>
                  <div><dt>{t('sculpt_value')}</dt><dd className="num" data-private>{fmtEur(shown.value)}</dd></div>
                  <div><dt>{t('invested')}</dt><dd className="num" data-private>{fmtEur(shown.cost)}</dd></div>
                  <div><dt>{t('gain_loss')}</dt><dd className={`num is-${direction(shown.gain)}`} data-private>
                    {ARROW[direction(shown.gain)]} {signed(shown.gain, fmtEur)} <small>{signedPct(shown.gainPct)}</small>
                  </dd></div>
                </dl>
              </>
            )}
          </aside>

          <div ref={tapeWrapRef} className="sculpture__tape-wrap">
            <p className="sculpture__tape-label" id="sculpture-tape-label">
              {t('sculpt_tape')} · <span className="num" data-private>{fmtEur(sculpture.total)}</span>
              <span className="sculpture__tape-hint">{t('sculpt_tape_hint')}</span>
            </p>
            <div
              ref={tapeRef}
              className="sculpture__tape"
              data-lenis-prevent-horizontal
              role="group"
              aria-labelledby="sculpture-tape-label"
              onKeyDown={onTapeKey}
              onPointerLeave={() => setHovered(null)}
            >
              {sculpture.pillars.map(p => (
                <button
                  key={p.key}
                  type="button"
                  className={`sculpture__chip${p.key === selected ? ' is-selected' : ''}${p.key === hovered ? ' is-hovered' : ''}`}
                  aria-pressed={p.key === selected}
                  aria-label={`${shortName(p.name)} ${fmtPercent(p.weight, 1)}: ${t('sculpt_value')} ${fmtEur(p.value)}, ${t('gain_loss')} ${signedPct(p.gainPct)}`}
                  onClick={() => select(p.key)}
                  onPointerEnter={() => setHovered(p.key)}
                  onFocus={() => setHovered(p.key)}
                  onBlur={() => setHovered(null)}
                >
                  <span className="sculpture__chip-bar" style={{ '--h': (p.height / 3.2).toFixed(3) }} aria-hidden="true" />
                  <span className="sculpture__chip-name">{shortName(p.name)}</span>{' '}
                  <span className="sculpture__chip-weight num">{fmtPercent(p.weight, 1)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Legend({ t }) {
  return (
    <ul className="sculpture__legend">
      <li><span className="sculpture__swatch sculpture__swatch--cost" aria-hidden="true" />{t('sculpt_legend_cost')}</li>
      <li><span className="sculpture__swatch sculpture__swatch--gain" aria-hidden="true" />{t('sculpt_legend_gain')}</li>
      <li><span className="sculpture__swatch sculpture__swatch--loss" aria-hidden="true" />{t('sculpt_legend_loss')}</li>
      <li className="sculpture__legend-rows">{t('sculpt_rows')}</li>
    </ul>
  );
}
