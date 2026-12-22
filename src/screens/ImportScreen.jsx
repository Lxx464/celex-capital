import React, { useRef, useEffect } from 'react';
import { ShieldCheck, TrendingUp, PieChart } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import FAQSection from '../components/FAQSection';
import SectionSeam from '../ui/SectionSeam';
import LandingHero from '../components/landing/LandingHero';
import ProductAnatomy from '../components/landing/ProductAnatomy';
import DeviceScene from '../components/landing/DeviceScene';
import ImportDock from '../components/import/ImportDock';
import { scrollToTarget } from '../lib/smoothScroll';
import GuideLink from '../shell/GuideLink';

const BROKERS = [
  ['scalable', 'Scalable Capital'], ['tr', 'Trade Republic'], ['smartbroker', 'Smartbroker+'], ['ibkr', 'Interactive Brokers'],
  ['comdirect', 'Comdirect'], ['ing', 'ING'], ['consorsbank', 'Consorsbank'],
];

export default function ImportScreen({ lang, onLoadDemo, onOpenGuide, onImportFile, onManualEntry, focusImport, onFocusImportDone }) {
  const t = useLang();
  const rootRef = useRef(null);
  const dropzoneRef = useRef(null);

  const scrollToDropzone = () => {
    const dock = dropzoneRef.current;
    if (!dock) return;
    // A long way down (from the top of the page, or right after leaving
    // the demo) is a jump, not a glide: animating across several screens
    // of scenes only delays the step the visitor asked for.
    const far = Math.abs(dock.getBoundingClientRect().top) > innerHeight * 2;
    scrollToTarget(dock, { block: 'center', instant: far });
    dock.focus({ preventScroll: true });
    // Sections above the dock may still settle while the smooth scroll
    // runs (lazy images, deferred rendering, leaving the demo). If the
    // scroll ends with the dock out of view, finish the jump directly.
    const scroller = dock.closest('.app-shell__scroll');
    if (!scroller) return;
    const settle = () => {
      const r = dock.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) dock.scrollIntoView({ block: 'center', behavior: 'instant' });
    };
    // Whoever scrolls, taps or types first has taken over: never pull the page back then.
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    let timer = 0;
    const stop = () => {
      clearTimeout(timer);
      scroller.removeEventListener('scrollend', settle);
      inputs.forEach(type => window.removeEventListener(type, stop, true));
    };
    if ('onscrollend' in window) scroller.addEventListener('scrollend', settle, { once: true });
    timer = setTimeout(() => { settle(); stop(); }, 1200);
    inputs.forEach(type => window.addEventListener(type, stop, { capture: true, passive: true }));
  };

  // Arriving from the demo's "import your own portfolio": go straight to the import step.
  useEffect(() => {
    if (!focusImport) return;
    scrollToDropzone();
    onFocusImportDone?.();
  }, [focusImport, onFocusImportDone]);

  return (
    <div className="s-import" ref={rootRef}>
      <LandingHero onStart={scrollToDropzone} onLoadDemo={onLoadDemo} />
        <div className="s-import-hero__brokers" aria-label={t('supported_brokers')}>
          <span className="s-import-hero__brokers-lbl">{t('supported_brokers')}</span>
          {BROKERS.map(([id, name]) => (
            <GuideLink key={id} id={id} lang={lang} onOpenGuide={onOpenGuide} className="s-import-hero__broker-pill">{name}</GuideLink>
          ))}
          <button
            type="button"
            className="s-import-hero__broker-pill s-import-hero__broker-pill--more"
            onClick={() => onOpenGuide()}
            title={t('view_guide')}
          >
            {t('and_more')}
          </button>
        </div>

      <SectionSeam index={1} total={4} label={t('landing_perspective')} />
      <ProductAnatomy onLoadDemo={onLoadDemo} onStart={scrollToDropzone} />

      {/* ── 2. Principles: device scene (CSV → Celex) and three equal columns ── */}
      <SectionSeam index={2} total={4} label={t('seam_principles')} />
      <section className="s-import-pillars-section">
        <div className="s-import-pillars-section__header">
          <h2 className="s-import-pillars-section__title">{t('story_pillars_title')}</h2>
          <p className="lp-scene__lead">{t('scene_lead')}</p>
        </div>

        <DeviceScene />

        <div className="s-import-pillars">
          {/* Card 01: Privacy */}
          <article className="s-import-pillar-card">
            <div className="s-import-pillar-card__header">
              <div className="s-import-pillar-card__index">
                <span className="s-import-pillar-card__num">01</span>
                <span className="s-import-pillar-card__line" />
                <span className="s-import-pillar-card__badge">{t('story_step_1_badge')}</span>
              </div>
              <ShieldCheck size={18} className="s-import-pillar-card__icon" />
            </div>

            <h3 className="s-import-pillar-card__title">{t('story_step_1_title')}</h3>
            <p className="s-import-pillar-card__desc">{t('story_step_1_desc')}</p>

            <div className="s-import-pillar-card__spec">
              <div className="s-import-pillar-card__spec-row">
                <span>{t('story_spec_1_lbl1')}</span>
                <span className="s-import-pillar-card__spec-val">{t('story_spec_1_val1')}</span>
              </div>
              <div className="s-import-pillar-card__spec-row">
                <span>{t('story_spec_1_lbl2')}</span>
                <span className="s-import-pillar-card__spec-val">{t('story_spec_1_val2')}</span>
              </div>
            </div>
          </article>

          {/* Card 02: Market Data */}
          <article className="s-import-pillar-card">
            <div className="s-import-pillar-card__header">
              <div className="s-import-pillar-card__index">
                <span className="s-import-pillar-card__num">02</span>
                <span className="s-import-pillar-card__line" />
                <span className="s-import-pillar-card__badge">{t('story_step_2_badge')}</span>
              </div>
              <TrendingUp size={18} className="s-import-pillar-card__icon" />
            </div>

            <h3 className="s-import-pillar-card__title">{t('story_step_2_title')}</h3>
            <p className="s-import-pillar-card__desc">{t('story_step_2_desc')}</p>

            <div className="s-import-pillar-card__spec">
              <div className="s-import-pillar-card__spec-row">
                <span>{t('story_spec_2_lbl1')}</span>
                <span className="s-import-pillar-card__spec-val">{t('story_spec_2_val1')}</span>
              </div>
              <div className="s-import-pillar-card__spec-row">
                <span>{t('story_spec_2_lbl2')}</span>
                <span className="s-import-pillar-card__spec-val">{t('story_spec_2_val2')}</span>
              </div>
            </div>
          </article>

          {/* Card 03: Precision Analytics */}
          <article className="s-import-pillar-card">
            <div className="s-import-pillar-card__header">
              <div className="s-import-pillar-card__index">
                <span className="s-import-pillar-card__num">03</span>
                <span className="s-import-pillar-card__line" />
                <span className="s-import-pillar-card__badge">{t('story_step_3_badge')}</span>
              </div>
              <PieChart size={18} className="s-import-pillar-card__icon" />
            </div>

            <h3 className="s-import-pillar-card__title">{t('story_step_3_title')}</h3>
            <p className="s-import-pillar-card__desc">{t('story_step_3_desc')}</p>

            <div className="s-import-pillar-card__spec">
              <div className="s-import-pillar-card__spec-row">
                <span>{t('story_spec_3_lbl1')}</span>
                <span className="s-import-pillar-card__spec-val">{t('story_spec_3_val1')}</span>
              </div>
              <div className="s-import-pillar-card__spec-row">
                <span>{t('story_spec_3_lbl2')}</span>
                <span className="s-import-pillar-card__spec-val">{t('story_spec_3_val2')}</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* ── 3. Import dock: the call to action after the visitor has seen and trusted it ── */}
      <SectionSeam index={3} total={4} label={t('seam_start')} />
      <ImportDock dockRef={dropzoneRef} onImportFile={onImportFile} onManualEntry={onManualEntry} onOpenGuide={onOpenGuide} />

      {/* ── 4. FAQ Section ── */}
      <SectionSeam index={4} total={4} label={t('seam_faq')} />
      <FAQSection />
    </div>
  );
}
