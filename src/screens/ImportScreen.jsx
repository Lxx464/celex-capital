import React, { useState, useRef, useCallback, useEffect, lazy, Suspense } from 'react';
import { UploadCloud, Play, Check, FileUp, FileText, AlertTriangle } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { parsePortfolioCSV, validateImportFile } from '../lib/csv';
import { Button } from '@heroui/react';
import { gsap, useGSAP } from '../lib/gsap';
import FAQSection from '../components/FAQSection';

const ScrollStory3D = lazy(() => import('../ui/ScrollStory3D'));

const STEP_KEYS = ['upload_step_1', 'upload_step_2', 'upload_step_3', 'upload_step_4'];

export default function ImportScreen({ onLoadDemo, onOpenGuide }) {
  const t = useLang();
  const { setHoldings } = usePortfolio();
  const inputRef = useRef(null);
  const rootRef = useRef(null);

  const step0Ref = useRef(null);
  const step1Ref = useRef(null);
  const step2Ref = useRef(null);
  const dockRef = useRef(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  // Initial reveal animation
  useGSAP(() => {
    gsap.from('.s-import-hero, .s-import-chapter:first-child .s-import-chapter__card', {
      opacity: 0,
      y: 14,
      duration: 0.35,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'all',
    });
  }, { scope: rootRef });

  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState(-1);   // -1 = idle
  const [file, setFile] = useState(null);  // { name, size }
  const [error, setError] = useState(null); // translation key

  // Scroll tracking on .app-shell__scroll
  useEffect(() => {
    const container = document.querySelector('.app-shell__scroll');
    if (!container) return;

    const onScroll = () => {
      if (!rootRef.current) return;
      const cRect = container.getBoundingClientRect();
      const centerY = cRect.top + cRect.height * 0.45;

      const r0 = step0Ref.current?.getBoundingClientRect();
      const r1 = step1Ref.current?.getBoundingClientRect();
      const r2 = step2Ref.current?.getBoundingClientRect();
      const rDock = dockRef.current?.getBoundingClientRect();

      if (!r0 || !r1 || !r2) return;

      const y0 = r0.top + r0.height / 2;
      const y1 = r1.top + r1.height / 2;
      const y2 = r2.top + r2.height / 2;
      const yDock = rDock ? (rDock.top + rDock.height / 2) : (y2 + 600);

      // Find closest active chapter to viewport center
      const d0 = Math.abs(centerY - y0);
      const d1 = Math.abs(centerY - y1);
      const d2 = Math.abs(centerY - y2);

      let step = 0;
      if (d1 < d0 && d1 <= d2) step = 1;
      else if (d2 < d0 && d2 < d1) step = 2;
      setActiveStep(step);

      // Smooth continuous progress from top through chapters to dock (1.00)
      const totalDist = yDock - y0;
      if (totalDist > 0) {
        const curProgress = (centerY - y0) / totalDist;
        const p = Math.max(0, Math.min(1, curProgress * 0.82 + 0.18));
        setScrollProgress(p);
      }
    };

    container.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => container.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToStep = index => {
    const refs = [step0Ref, step1Ref, step2Ref, dockRef];
    const target = refs[index]?.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const scrollToDropzone = () => {
    if (dockRef.current) {
      dockRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const loadFile = useCallback(file => {
    const problem = validateImportFile(file);
    if (problem) { setError(problem); return; }
    setError(null);
    setFile({ name: file.name, size: file.size });
    setStep(0);
    const reader = new FileReader();

    reader.onload = e => {
      setStep(1);
      let parsed = [];
      try {
        parsed = parsePortfolioCSV(e.target.result);
      } catch (err) {
        console.error('[Import] parse failed', err);
      }
      if (!parsed.length) {
        setStep(-1);
        setError('import_err_empty');
        return;
      }
      setStep(2);

      const stamp = new Date().toLocaleString('de-DE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });

      try {
        const prev = localStorage.getItem('port_v2');
        if (prev) {
          localStorage.setItem('port_snapshot_backup', prev);
          localStorage.setItem('port_snapshot_stamp', localStorage.getItem('port_synced') || stamp);
        }
        localStorage.setItem('port_v2', JSON.stringify(parsed));
        localStorage.setItem('port_synced', stamp);
      } catch {}
      setStep(3);

      requestAnimationFrame(() => {
        setHoldings(parsed, stamp);
        setStep(-1);
      });
    };

    reader.onerror = () => { setStep(-1); setError('import_err_file'); };
    reader.readAsText(file, 'utf-8');
  }, [setHoldings]);

  const busy = step >= 0;
  const progress = busy ? Math.round(((step + 1) / STEP_KEYS.length) * 100) : 0;
  const sizeLabel = file ? (file.size >= 1024 * 1024
    ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(file.size / 1024))} KB`) : '';

  return (
    <div className="s-import" ref={rootRef}>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv,text/plain,application/vnd.ms-excel"
        aria-label={t('import_csv')}
        className="s-import__file"
        onChange={e => { const f = e.target.files && e.target.files[0]; if (f) loadFile(f); e.target.value = ''; }}
      />

      {/* ── 1. Hero Section (Clear, Authoritative, Action-Driven) ── */}
      <header className="s-import-hero">
        <div className="s-import-hero__badge">
          <span className="s-import-hero__dot" />
          <span>{t('privacy_promise')}</span>
        </div>
        <h1 className="s-import-hero__title">
          {t('hero_headline')}
        </h1>
        <p className="s-import-hero__sub">
          {t('hero_sub')}
        </p>

        <div className="s-import-hero__actions">
          <Button variant="primary" size="lg" onPress={onLoadDemo}>
            <Play size={14} strokeWidth={2} />
            <span>{t('demo_load')}</span>
          </Button>
          <Button variant="secondary" size="lg" onPress={scrollToDropzone}>
            <UploadCloud size={14} strokeWidth={2} />
            <span>{t('import_btn')}</span>
          </Button>
          <Button variant="ghost" size="lg" onPress={onOpenGuide}>
            <span>{t('nav_guide')}</span>
          </Button>
        </div>

        <div className="s-import-hero__brokers">
          <span className="s-import-hero__brokers-lbl">{t('supported_brokers')}</span>
          {['Scalable Capital', 'Trade Republic', 'Smartbroker+', 'Interactive Brokers', 'Comdirect', 'ING', 'Consorsbank'].map(b => (
            <span key={b} className="s-import-hero__broker-pill">{b}</span>
          ))}
        </div>
      </header>

      {/* ── 2. Side-by-Side 3D Scrollytelling Showcase ── */}
      <section className="s-import-showcase">
        {/* Left Column: Sequential Narrative Chapters */}
        <div className="s-import-narrative">
          {/* Chapter 01: Vault */}
          <div ref={step0Ref} className={`s-import-chapter${activeStep === 0 ? ' is-active' : ''}`}>
            <div className="s-import-chapter__card">
              <div className="s-import-chapter__index">
                <span className="s-import-chapter__num">01</span>
                <span className="s-import-chapter__line" />
                <span className="s-import-chapter__tag">{t('story_step_1_badge')}</span>
              </div>
              <h2 className="s-import-chapter__title">{t('story_step_1_title')}</h2>
              <p className="s-import-chapter__desc">{t('story_step_1_desc')}</p>

              <div className="s-import-chapter__telemetry">
                <div className="s-import-chapter__telemetry-row">
                  <span>{t('story_telemetry_storage')}</span>
                  <span className="s-import-chapter__telemetry-val">LOCALSTORAGE (CLIENT)</span>
                </div>
                <div className="s-import-chapter__telemetry-row">
                  <span>{t('story_telemetry_leakage')}</span>
                  <span className="s-import-chapter__telemetry-val">0.00 B // 100% AIR-GAPPED</span>
                </div>
              </div>

              <div className="s-import-chapter__tags">
                <span className="s-import-chapter__pill">{t('story_step_1_tag1')}</span>
                <span className="s-import-chapter__pill">{t('story_step_1_tag2')}</span>
                <span className="s-import-chapter__pill">{t('story_step_1_tag3')}</span>
              </div>
            </div>
          </div>

          {/* Chapter 02: Multi-Exchange Liquidity Mesh */}
          <div ref={step1Ref} className={`s-import-chapter${activeStep === 1 ? ' is-active' : ''}`}>
            <div className="s-import-chapter__card">
              <div className="s-import-chapter__index">
                <span className="s-import-chapter__num">02</span>
                <span className="s-import-chapter__line" />
                <span className="s-import-chapter__tag">{t('story_step_2_badge')}</span>
              </div>
              <h2 className="s-import-chapter__title">{t('story_step_2_title')}</h2>
              <p className="s-import-chapter__desc">{t('story_step_2_desc')}</p>

              <div className="s-import-chapter__telemetry">
                <div className="s-import-chapter__telemetry-row">
                  <span>ACTIVE NODES</span>
                  <span className="s-import-chapter__telemetry-val">XETRA · NYSE · LSE · TSE · SIX</span>
                </div>
                <div className="s-import-chapter__telemetry-row">
                  <span>{t('story_telemetry_stream')}</span>
                  <span className="s-import-chapter__telemetry-val">SUB-SECOND QUOTE STREAM</span>
                </div>
              </div>

              <div className="s-import-chapter__tags">
                <span className="s-import-chapter__pill">{t('story_step_2_tag1')}</span>
                <span className="s-import-chapter__pill">{t('story_step_2_tag2')}</span>
                <span className="s-import-chapter__pill">{t('story_step_2_tag3')}</span>
              </div>
            </div>
          </div>

          {/* Chapter 03: 3D Terminal Analytics Assembly */}
          <div ref={step2Ref} className={`s-import-chapter${activeStep === 2 ? ' is-active' : ''}`}>
            <div className="s-import-chapter__card">
              <div className="s-import-chapter__index">
                <span className="s-import-chapter__num">03</span>
                <span className="s-import-chapter__line" />
                <span className="s-import-chapter__tag">{t('story_step_3_badge')}</span>
              </div>
              <h2 className="s-import-chapter__title">{t('story_step_3_title')}</h2>
              <p className="s-import-chapter__desc">{t('story_step_3_desc')}</p>

              <div className="s-import-chapter__telemetry">
                <div className="s-import-chapter__telemetry-row">
                  <span>{t('story_telemetry_math')}</span>
                  <span className="s-import-chapter__telemetry-val">TIME-WEIGHTED RETURN (TWR)</span>
                </div>
                <div className="s-import-chapter__telemetry-row">
                  <span>{t('story_telemetry_forecast')}</span>
                  <span className="s-import-chapter__telemetry-val">12-MONTH WATERFALL</span>
                </div>
              </div>

              <div className="s-import-chapter__tags">
                <span className="s-import-chapter__pill">{t('story_step_3_tag1')}</span>
                <span className="s-import-chapter__pill">{t('story_step_3_tag2')}</span>
                <span className="s-import-chapter__pill">{t('story_step_3_tag3')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sticky 3D Canvas Stage */}
        <div className="s-import-showcase__stage">
          <div className="s-import-showcase__canvas-box">
            <Suspense fallback={null}>
              <ScrollStory3D progress={scrollProgress} />
            </Suspense>
          </div>

          {/* Floating Stage Controls */}
          <div className="s-import-showcase__hud" aria-label="Showcase Controls">
            <button
              className={`s-import-showcase__hud-btn${activeStep === 0 ? ' is-active' : ''}`}
              onClick={() => scrollToStep(0)}
            >
              01
            </button>
            <button
              className={`s-import-showcase__hud-btn${activeStep === 1 ? ' is-active' : ''}`}
              onClick={() => scrollToStep(1)}
            >
              02
            </button>
            <button
              className={`s-import-showcase__hud-btn${activeStep === 2 ? ' is-active' : ''}`}
              onClick={() => scrollToStep(2)}
            >
              03
            </button>
          </div>
        </div>
      </section>

      {/* ── 3. Terminal Dock & Drop Zone ── */}
      <section ref={dockRef} className="s-import-dock">
        <div className="s-import-dock__header">
          <span className="s-import-dock__badge">{t('story_step_4_badge')}</span>
          <h2 className="s-import-dock__title">{t('story_step_4_title')}</h2>
          <p className="s-import-dock__desc">{t('story_step_4_desc')}</p>
        </div>

        <div
          className={`s-import__zone${dragging ? ' is-dragging' : ''}${busy ? ' is-busy' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files[0]); }}
          onClick={() => { if (!busy) inputRef.current && inputRef.current.click(); }}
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
          <Button variant="primary" onPress={() => inputRef.current && inputRef.current.click()}>
            <UploadCloud size={14} strokeWidth={2} />
            {t('import_btn')}
          </Button>
          <Button variant="secondary" onPress={onLoadDemo}>
            <Play size={13} strokeWidth={2} />
            {t('demo_load')}
          </Button>
          <Button variant="ghost" onPress={onOpenGuide}>
            {t('nav_guide')}
          </Button>
        </div>

        {error && (
          <p className="s-import__error" role="alert">
            <AlertTriangle size={13} strokeWidth={2} />
            {t(error)}
          </p>
        )}
        <p className="s-import__note">{t('demo_hint')}</p>

        <ul className="s-import__features">
          {[1, 2, 3, 4, 5, 6].map(n => (
            <li key={n} className="s-import__feature">{t('feature_' + n)}</li>
          ))}
        </ul>

        <FAQSection />
      </section>
    </div>
  );
}
