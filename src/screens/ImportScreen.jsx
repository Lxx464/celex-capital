import React, { useState, useRef, useCallback } from 'react';
import { UploadCloud, Play, Check, FileUp, FileText, AlertTriangle, ShieldCheck, TrendingUp, PieChart } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { parsePortfolioCSV, validateImportFile } from '../lib/csv';
import { Button } from '@heroui/react';
import { gsap, useGSAP } from '../lib/gsap';
import FAQSection from '../components/FAQSection';

const STEP_KEYS = ['upload_step_1', 'upload_step_2', 'upload_step_3', 'upload_step_4'];

export default function ImportScreen({ onLoadDemo, onOpenGuide }) {
  const t = useLang();
  const { setHoldings } = usePortfolio();
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const dropzoneRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState(-1);   // -1 = idle
  const [file, setFile] = useState(null);  // { name, size }
  const [error, setError] = useState(null); // translation key

  // Initial smooth reveal
  useGSAP(() => {
    gsap.from('.s-import-hero, .s-import-dock, .s-import-pillars-section', {
      opacity: 0,
      y: 14,
      duration: 0.35,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'all',
    });
  }, { scope: rootRef });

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

  const openFileChooser = () => {
    if (!busy && inputRef.current) {
      inputRef.current.click();
    }
  };

  const scrollToDropzone = () => {
    if (dropzoneRef.current) {
      dropzoneRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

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
          <Button variant="secondary" size="lg" onPress={openFileChooser}>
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
          <button
            type="button"
            className="s-import-hero__broker-pill s-import-hero__broker-pill--more"
            onClick={onOpenGuide}
            title={t('view_guide')}
          >
            {t('and_more')}
          </button>
        </div>
      </header>

      {/* ── 2. Terminal Dock & Drop Zone (Direct, Prominent Access) ── */}
      <section ref={dropzoneRef} className="s-import-dock">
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
      </section>

      {/* ── 3. Three Core Pillars (Clean, Balanced Apple-Grade Cards) ── */}
      <section className="s-import-pillars-section">
        <div className="s-import-pillars-section__header">
          <span className="s-import-pillars-section__badge">{t('story_pillars_badge')}</span>
          <h2 className="s-import-pillars-section__title">{t('story_pillars_title')}</h2>
        </div>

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

            <div className="s-import-pillar-card__tags">
              <span className="s-import-pillar-card__pill">{t('story_step_1_tag1')}</span>
              <span className="s-import-pillar-card__pill">{t('story_step_1_tag2')}</span>
              <span className="s-import-pillar-card__pill">{t('story_step_1_tag3')}</span>
            </div>
          </article>

          {/* Card 02: Real-time Market Data */}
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

            <div className="s-import-pillar-card__tags">
              <span className="s-import-pillar-card__pill">{t('story_step_2_tag1')}</span>
              <span className="s-import-pillar-card__pill">{t('story_step_2_tag2')}</span>
              <span className="s-import-pillar-card__pill">{t('story_step_2_tag3')}</span>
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

            <div className="s-import-pillar-card__tags">
              <span className="s-import-pillar-card__pill">{t('story_step_3_tag1')}</span>
              <span className="s-import-pillar-card__pill">{t('story_step_3_tag2')}</span>
              <span className="s-import-pillar-card__pill">{t('story_step_3_tag3')}</span>
            </div>
          </article>
        </div>
      </section>

      {/* ── 4. Key Guarantees & Checkpoints ── */}
      <ul className="s-import__features">
        {[1, 2, 3, 4, 5, 6].map(n => (
          <li key={n} className="s-import__feature">{t('feature_' + n)}</li>
        ))}
      </ul>

      {/* ── 5. FAQ Section ── */}
      <FAQSection />
    </div>
  );
}
