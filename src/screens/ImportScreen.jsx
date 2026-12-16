import React, { useState, useRef, useCallback, useEffect } from 'react';
import { UploadCloud, Play, Check, FileUp, FileText, AlertTriangle, ShieldCheck, TrendingUp, PieChart, ArrowDown, ArrowUpRight, PencilLine } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { Button } from '@heroui/react';
import FAQSection from '../components/FAQSection';
import SectionSeam from '../ui/SectionSeam';
import SculptureHero from '../components/sculpture/SculptureHero';
import ProductAnatomy from '../components/landing/ProductAnatomy';
import DeviceScene from '../components/landing/DeviceScene';
import { scrollToTarget } from '../lib/smoothScroll';

const STEP_KEYS = ['upload_step_1', 'upload_step_2', 'upload_step_3', 'upload_step_4'];

export default function ImportScreen({ onLoadDemo, onOpenGuide, onImportFile, onManualEntry, focusImport, onFocusImportDone }) {
  const t = useLang();
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const dropzoneRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState(-1);   // -1 = idle
  const [file, setFile] = useState(null);  // { name, size }
  const [error, setError] = useState(null); // translation key

  const loadFile = useCallback(file => {
    if (!file) return;
    setError(null);
    setFile({ name: file.name, size: file.size });
    setStep(-1);
    onImportFile(file);
  }, [onImportFile]);

  const busy = step >= 0;
  const progress = busy ? Math.round(((step + 1) / STEP_KEYS.length) * 100) : 0;
  const sizeLabel = file ? (file.size >= 1024 * 1024
    ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(file.size / 1024))} KB`) : '';

  const openFileChooser = () => {
    if (!busy && inputRef.current) {
      inputRef.current.click();
    }
  };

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
    if ('onscrollend' in window) scroller.addEventListener('scrollend', settle, { once: true });
    setTimeout(settle, 1200);
  };

  // Arriving from the demo's "import your own portfolio": go straight to the import step.
  useEffect(() => {
    if (!focusImport) return;
    scrollToDropzone();
    onFocusImportDone?.();
  }, [focusImport, onFocusImportDone]);

  return (
    <div className="s-import" ref={rootRef}>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.txt,.tsv,.pdf,text/csv,text/plain,text/tab-separated-values,application/vnd.ms-excel,application/pdf"
        aria-label={t('import_csv')}
        className="s-import__file"
        onChange={e => { const f = e.target.files && e.target.files[0]; if (f) loadFile(f); e.target.value = ''; }}
      />

      <SculptureHero onStart={scrollToDropzone} onLoadDemo={onLoadDemo} onOpenGuide={onOpenGuide} />
        <div className="s-import-hero__brokers" aria-label={t('supported_brokers')}>
          <span className="s-import-hero__brokers-lbl">{t('supported_brokers')}</span>
          {['Scalable Capital', 'Trade Republic', 'Smartbroker+', 'Interactive Brokers', 'Comdirect', 'ING', 'Consorsbank'].map(b => (
            <span key={b} className="s-import-hero__broker-pill">{b}</span>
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
      <section ref={dropzoneRef} className="s-import-dock" tabIndex={-1} aria-label={t('import_csv')}>
        <div className="s-import-dock__header">
          <h2 className="s-import-dock__title">{t('story_step_4_title')}</h2>
          <p className="s-import-dock__desc">{t('story_step_4_desc')}</p>
          <p className="s-import-dock__steps-label" id="dock-steps-label">{t('dock_steps_label')}</p>
          <ol className="s-import-dock__steps" aria-labelledby="dock-steps-label">
            <li>{t('dock_step_1')}</li>
            <li>{t('dock_step_2')}</li>
            <li>{t('dock_step_3')}</li>
          </ol>
        </div>

        <div
          className={`s-import__zone${dragging ? ' is-dragging' : ''}${busy ? ' is-busy' : ''}`}
          role="button"
          tabIndex={0}
          aria-disabled={busy}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFileChooser(); } }}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); e.stopPropagation(); setDragging(false); if (!busy) loadFile(e.dataTransfer.files[0]); }}
          onClick={openFileChooser}
        >
          {dragging && (
            <div className="s-import__overlay">
              <FileUp size={32} strokeWidth={1.5} />
              <span className="s-import__overlay-title">{t('drop_hint_long')}</span>
            </div>
          )}

          {busy && (
            <div className="s-import__overlay">
              <span className="s-import__overlay-title">{t('processing_title')}</span>
              {file && (
                <div className="s-import__filecard" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={t('import_progress_lbl')}>
                  <span className="s-import__filecard-icon"><FileText size={16} strokeWidth={1.6} /></span>
                  <div className="s-import__filecard-body">
                    <span className="s-import__filecard-name">{file.name}</span>
                    <span className="s-import__filecard-meta">CSV · {sizeLabel} · <span className="num">{progress}%</span></span>
                    <span className="s-import__bar"><span className="s-import__bar-fill" style={{ width: `${progress}%` }} /></span>
                  </div>
                </div>
              )}
              <ol className="s-import__steps">
                {STEP_KEYS.map((key, i) => (
                  <li key={key} className={`s-import__step${step > i ? ' is-done' : step === i ? ' is-current' : ''}`}>
                    <span className="s-import__step-dot">{step > i && <Check size={9} strokeWidth={4} />}</span>
                    {t(key)}
                  </li>
                ))}
              </ol>
            </div>
          )}

          <UploadCloud size={32} strokeWidth={1.4} className="s-import__icon" />
          <span className="s-import__title">{t('upload_drop_title')}</span>
          <span className="s-import__hint">
            <strong>{t('supported_brokers')}</strong> {t('broker_list')}
          </span>
        </div>

        <div className="s-import__actions">
          <Button variant="primary" onPress={openFileChooser}>
            <UploadCloud size={14} strokeWidth={2} />
            {t('import_btn')}
          </Button>
          <Button variant="secondary" onPress={() => onManualEntry()}>
            <PencilLine size={13} strokeWidth={2} />
            {t('manual_entry')}
          </Button>
        </div>

        {error && (
          <p className="s-import__error" role="alert">
            <AlertTriangle size={13} strokeWidth={2} />
            {t(error)}
          </p>
        )}
        <p className="s-import__note">
          {t('import_formats')}
          <button type="button" className="s-import__link" onClick={() => onOpenGuide()}>{t('view_guide')}</button>
        </p>
      </section>

      {/* ── 4. FAQ Section ── */}
      <SectionSeam index={4} total={4} label={t('seam_faq')} />
      <FAQSection />
    </div>
  );
}
