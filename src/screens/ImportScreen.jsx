import React, { useState, useRef, useCallback, useEffect, lazy, Suspense } from 'react';
import { UploadCloud, Play, Check, FileUp, FileText, AlertTriangle, ChevronDown } from 'lucide-react';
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
  const step3Ref = useRef(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  // Initial reveal animation
  useGSAP(() => {
    gsap.from('.s-import-story__nav, .s-import-story__step:first-child .s-import-story__card', {
      opacity: 0,
      y: 12,
      duration: 0.35,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'all',
    });
  }, { scope: rootRef });

  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState(-1);   // -1 = idle
  const [file, setFile] = useState(null);  // { name, size } of the file being parsed
  const [error, setError] = useState(null); // translation key

  // Scroll tracking on .app-shell__scroll
  useEffect(() => {
    const container = document.querySelector('.app-shell__scroll');
    if (!container) return;

    const onScroll = () => {
      if (!rootRef.current) return;
      const st = container.scrollTop;
      const sh = container.scrollHeight - container.clientHeight;
      if (sh <= 0) return;

      // Progress normalized from 0.0 at top to 1.0 at step 4
      const p = Math.min(1, Math.max(0, st / (sh * 0.76)));
      setScrollProgress(p);

      if (p < 0.28) setActiveStep(0);
      else if (p < 0.58) setActiveStep(1);
      else if (p < 0.84) setActiveStep(2);
      else setActiveStep(3);
    };

    container.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => container.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToStep = index => {
    const refs = [step0Ref, step1Ref, step2Ref, step3Ref];
    const target = refs[index]?.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

      {/* 3D Scrollytelling Stage */}
      <div className="s-import-story">
        {/* Sticky 3D Canvas Stage */}
        <div className="s-import-story__sticky-wrap">
          <Suspense fallback={null}>
            <ScrollStory3D progress={scrollProgress} />
          </Suspense>
        </div>

        {/* Sticky Chapter Navigator */}
        <nav className="s-import-story__nav" aria-label="3D Story Navigation">
          <div className="s-import-story__nav-pills">
            <button
              className={`s-import-story__nav-btn${activeStep === 0 ? ' is-active' : ''}`}
              onClick={() => scrollToStep(0)}
            >
              {t('story_step_1_nav')}
            </button>
            <button
              className={`s-import-story__nav-btn${activeStep === 1 ? ' is-active' : ''}`}
              onClick={() => scrollToStep(1)}
            >
              {t('story_step_2_nav')}
            </button>
            <button
              className={`s-import-story__nav-btn${activeStep === 2 ? ' is-active' : ''}`}
              onClick={() => scrollToStep(2)}
            >
              {t('story_step_3_nav')}
            </button>
            <button
              className={`s-import-story__nav-btn${activeStep === 3 ? ' is-active' : ''}`}
              onClick={() => scrollToStep(3)}
            >
              {t('story_step_4_nav')}
            </button>
          </div>

          <div className="s-import-story__quick-cta">
            <Button variant="secondary" size="sm" onPress={onLoadDemo}>
              <Play size={11} strokeWidth={2} />
              <span>{t('demo_load')}</span>
            </Button>
            <Button variant="ghost" size="sm" onPress={() => scrollToStep(3)}>
              <span>{t('story_quick_import')}</span>
              <ChevronDown size={11} strokeWidth={2} />
            </Button>
          </div>
        </nav>

        {/* Chapter 01: The Cryptographic Vault */}
        <section ref={step0Ref} className={`s-import-story__step${activeStep === 0 ? ' is-active' : ''}`}>
          <div className="s-import-story__card">
            <span className="s-import-story__eyebrow">
              <span className="s-import-story__eyebrow-dot" />
              {t('story_step_1_badge')}
            </span>
            <h2 className="s-import-story__headline">{t('story_step_1_title')}</h2>
            <p className="s-import-story__desc">{t('story_step_1_desc')}</p>

            <div className="s-import-story__telemetry">
              <div className="s-import-story__telemetry-row">
                <span>{t('story_telemetry_storage')}</span>
                <span className="s-import-story__telemetry-val">LOCALSTORAGE (CLIENT)</span>
              </div>
              <div className="s-import-story__telemetry-row">
                <span>{t('story_telemetry_leakage')}</span>
                <span className="s-import-story__telemetry-val">0.00 B // 100% PRIVATE</span>
              </div>
            </div>

            <div className="s-import-story__tags">
              <span className="s-import-story__tag">{t('story_step_1_tag1')}</span>
              <span className="s-import-story__tag">{t('story_step_1_tag2')}</span>
              <span className="s-import-story__tag">{t('story_step_1_tag3')}</span>
            </div>

            <span className="s-import-story__scroll-hint">
              <ChevronDown size={12} strokeWidth={2} />
              {t('story_scroll_hint')}
            </span>
          </div>
        </section>

        {/* Chapter 02: Real-time Multi-Exchange Liquidity Matrix */}
        <section ref={step1Ref} className={`s-import-story__step${activeStep === 1 ? ' is-active' : ''}`}>
          <div className="s-import-story__card">
            <span className="s-import-story__eyebrow">
              <span className="s-import-story__eyebrow-dot" />
              {t('story_step_2_badge')}
            </span>
            <h2 className="s-import-story__headline">{t('story_step_2_title')}</h2>
            <p className="s-import-story__desc">{t('story_step_2_desc')}</p>

            <div className="s-import-story__telemetry">
              <div className="s-import-story__telemetry-row">
                <span>NODES</span>
                <span className="s-import-story__telemetry-val">XETRA · NYSE · LSE · TSE · SIX</span>
              </div>
              <div className="s-import-story__telemetry-row">
                <span>{t('story_telemetry_stream')}</span>
                <span className="s-import-story__telemetry-val">SUB-SECOND / YAHOO FINANCE</span>
              </div>
            </div>

            <div className="s-import-story__tags">
              <span className="s-import-story__tag">{t('story_step_2_tag1')}</span>
              <span className="s-import-story__tag">{t('story_step_2_tag2')}</span>
              <span className="s-import-story__tag">{t('story_step_2_tag3')}</span>
            </div>
          </div>
        </section>

        {/* Chapter 03: 3D Terminal Analytics Assembly */}
        <section ref={step2Ref} className={`s-import-story__step${activeStep === 2 ? ' is-active' : ''}`}>
          <div className="s-import-story__card">
            <span className="s-import-story__eyebrow">
              <span className="s-import-story__eyebrow-dot" />
              {t('story_step_3_badge')}
            </span>
            <h2 className="s-import-story__headline">{t('story_step_3_title')}</h2>
            <p className="s-import-story__desc">{t('story_step_3_desc')}</p>

            <div className="s-import-story__telemetry">
              <div className="s-import-story__telemetry-row">
                <span>{t('story_telemetry_math')}</span>
                <span className="s-import-story__telemetry-val">TIME-WEIGHTED RETURN (TWR)</span>
              </div>
              <div className="s-import-story__telemetry-row">
                <span>{t('story_telemetry_forecast')}</span>
                <span className="s-import-story__telemetry-val">12-MONTH WATERFALL MATRIX</span>
              </div>
            </div>

            <div className="s-import-story__tags">
              <span className="s-import-story__tag">{t('story_step_3_tag1')}</span>
              <span className="s-import-story__tag">{t('story_step_3_tag2')}</span>
              <span className="s-import-story__tag">{t('story_step_3_tag3')}</span>
            </div>
          </div>
        </section>

        {/* Chapter 04: Terminal Runway & Drop Zone */}
        <section ref={step3Ref} className="s-import-story__step s-import-story__step--final">
          <div style={{ textAlign: 'center', marginBottom: 'var(--s-4)' }}>
            <span className="s-import-story__eyebrow">{t('story_step_4_badge')}</span>
            <h2 className="s-import-story__headline" style={{ marginTop: 'var(--s-2)' }}>{t('story_step_4_title')}</h2>
            <p className="s-import-story__desc" style={{ maxWidth: '48ch', margin: 'var(--s-2) auto 0' }}>{t('story_step_4_desc')}</p>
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
    </div>
  );
}
