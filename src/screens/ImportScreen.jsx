import { useState, useRef, useCallback, lazy, Suspense } from 'react';
import { UploadCloud, Play, Check, FileUp, FileText, AlertTriangle, Sparkles } from 'lucide-react';
import { useLang } from '../context/LangCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { parsePortfolioCSV, validateImportFile } from '../lib/csv';
import { Button } from '@heroui/react';
import { gsap, useGSAP } from '../lib/gsap';
import FAQSection from '../components/FAQSection';

const WireGlobe = lazy(() => import('../ui/WireGlobe'));

const STEP_KEYS = ['upload_step_1', 'upload_step_2', 'upload_step_3', 'upload_step_4'];

export default function ImportScreen({ onLoadDemo, onOpenGuide }) {
  const t = useLang();
  const { setHoldings } = usePortfolio();
  const inputRef = useRef(null);
  const rootRef = useRef(null);

  // Start-page intro: the drop zone, actions and feature list rise in
  // reading order once. Instant under prefers-reduced-motion (lib/gsap).
  useGSAP(() => {
    gsap.from('.s-import__zone, .s-import__actions > *, .s-import__note, .s-import__feature, .faq-item', {
      opacity: 0, y: 8, duration: 0.24, stagger: 0.035, ease: 'power2.out', clearProps: 'all',
    });
  }, { scope: rootRef });
  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState(-1);   // -1 = idle
  const [file, setFile] = useState(null);  // { name, size } of the file being parsed
  const [error, setError] = useState(null); // translation key, shown under the drop zone

  /**
   * Progress reflects real work. The previous implementation advanced the
   * four steps on fixed 350/750/1150/1500 ms timers regardless of how long
   * parsing actually took, showing fake progress after the work was done.
   */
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

      // One frame so the final step paints before the screen swaps out.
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

      <div
        className={`s-import__zone${dragging ? ' is-dragging' : ''}${busy ? ' is-busy' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files[0]); }}
        onClick={() => { if (!busy) inputRef.current && inputRef.current.click(); }}
      >
        <Suspense fallback={null}><WireGlobe className="s-import__globe" /></Suspense>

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
          <Sparkles size={13} strokeWidth={2} />
          {t('demo_load_3d')}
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
    </div>
  );
}
