import { useState, useContext, useEffect, useRef } from 'react';
import { BROKER_ICONS } from '../data/brokerIcons';
import { Accordion } from 'radix-ui';
import { useLang, LangCtx } from '../context/LangCtx';
import { BROKER_GUIDES } from '../data/brokerGuides';
import { ChevronRight, Copy, Check, UploadCloud, PencilLine, Download } from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { downloadCSV, templateCSVLines } from '../lib/csv';
import { csvHelpFor, guideLink } from '../lib/langPath';
import { Drawer } from '../ui/Overlay';
import SlideMark from '../ui/SlideMark';

// Brand tiles are rendered locally. An earlier version fetched favicons
// from google.com/s2/favicons, which leaked the visitor's broker choice to
// a third party — the exact opposite of the product's privacy promise.
/**
 * Broker mark: the broker's line-art Arcticon, bundled locally (DS-v2 §9 —
 * nothing may reach a third-party host). Brokers without one get a mono
 * monogram in the same tile.
 */
function BrokerIcon({ id, name }) {
  const body = BROKER_ICONS[id];
  if (body) {
    return (
      <svg className="guide-broker__icon guide-broker__logo" viewBox="0 0 48 48" aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: body }} />
    );
  }
  const initials = (name || '').split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '·';
  return <span className="guide-broker__icon guide-broker__mono" aria-hidden="true">{initials}</span>;
}

function CopyTemplate({ template, t }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async (e) => {
    e.stopPropagation();
    if (!await copyText(template)) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button type="button" onClick={handleCopy} className="cx-btn" aria-live="polite">
      {copied ? <Check size={13} strokeWidth={2.5} className="guide-format__copied" /> : <Copy size={13} strokeWidth={2} />}
      {copied ? t('copied') : t('guide_copy_template')}
    </button>
  );
}

/** The template as a file: semicolon CSV with BOM so spreadsheet apps open the columns and umlauts correctly. */
function DownloadTemplate({ template, id, t }) {
  const handleDownload = (e) => {
    e.stopPropagation();
    const [head, ...rest] = templateCSVLines(template);
    downloadCSV(`celex-vorlage-${id}.csv`, ['\uFEFF' + head, ...rest]);
  };
  return (
    <button type="button" onClick={handleDownload} className="cx-btn">
      <Download size={13} strokeWidth={2} />
      {t('guide_download_template')}
    </button>
  );
}

const STATUS_HINT = { verified: 'guide_status_verified', unverified: 'guide_status_unverified', bookings: 'guide_status_bookings', template: 'guide_status_template' };
/** These have no positions file, so the columns shown are the ones of the template. */
const USES_TEMPLATE = new Set(['bookings', 'template']);

export default function GuidePanel({ open, onClose, initialBroker, onImportFile, onManualEntry }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const [tab, setTab] = useState('de');
  const [expandedBroker, setExpandedBroker] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (open && initialBroker) {
      const b = BROKER_GUIDES.find(item => item.id === initialBroker);
      if (b) {
        setTab(b.cat);
        setExpandedBroker(b.id);
        const timer = setTimeout(() => {
          const el = document.getElementById(`guide-broker-${b.id}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 120);
        return () => clearTimeout(timer);
      }
    } else if (!open) {
      setExpandedBroker(null);
    }
  }, [open, initialBroker]);

  const brokers = BROKER_GUIDES.filter(b => b.cat === tab);

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setExpandedBroker(null);
  };

  return (
      <Drawer open={open} onClose={onClose} title={t('guide_title')}>
        
        {onImportFile && (
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,.tsv,.pdf,text/csv,text/plain,text/tab-separated-values,application/vnd.ms-excel,application/pdf"
            aria-label={t('import_csv')}
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files && e.target.files[0];
              if (f) {
                onImportFile(f);
                onClose();
              }
              e.target.value = '';
            }}
          />
        )}

        <div className="s-section s-section--flush-bottom">
          <div className="cx-seg cx-seg--full">
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='de'?' cx-seg__btn--on':''}`}
              onClick={() => handleTabChange('de')}
            >
              {tab === 'de' && <SlideMark id="guide-tab" />}
              {t('guide_tab_de')}
            </button>
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='us'?' cx-seg__btn--on':''}`}
              onClick={() => handleTabChange('us')}
            >
              {tab === 'us' && <SlideMark id="guide-tab" />}
              {t('guide_tab_us')}
            </button>
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='intl'?' cx-seg__btn--on':''}`}
              onClick={() => handleTabChange('intl')}
            >
              {tab === 'intl' && <SlideMark id="guide-tab" />}
              {t('guide_tab_intl')}
            </button>
          </div>
        </div>

        <p className="guide-legend"><a {...csvHelpFor(lang)}>{t('csv_help_link')}</a> · <a {...guideLink('all', lang)}>{t('guides_all_link')}</a></p>

        <p className="guide-legend">{t('guide_legend')}</p>

        <Accordion.Root
          type="single"
          collapsible
          value={expandedBroker || ''}
          onValueChange={val => setExpandedBroker(val || null)}
          className="guide-body"
        >
          {brokers.map(b => {
            const steps = lang === 'en' ? b.en : lang === 'zh' ? b.zh : b.de;
            const note = lang === 'en' ? b.noteEN : lang === 'zh' ? b.noteZH : b.noteDE;
            return (
              <Accordion.Item
                key={b.id}
                value={b.id}
                id={`guide-broker-${b.id}`}
                className="guide-broker"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="guide-broker__head">
                    <span className="guide-broker__head-inner">
                      <BrokerIcon id={b.id} name={b.nameKey ? t(b.nameKey) : b.name} />
                      <span className="guide-broker__name">{b.nameKey ? t(b.nameKey) : b.name}</span>
                      {b.status && <span className={`cx-tag guide-broker__status guide-broker__status--${b.status}`}>{t('guide_chip_' + b.status)}</span>}
                      <ChevronRight size={14} strokeWidth={2} className="guide-broker__chevron-icon" />
                    </span>
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="guide-broker__content">
                  <div className="guide-broker__inner">
                    <ol className="guide-steps">
                      {steps.map((step, i) => <li key={i} className="guide-step">{step}</li>)}
                    </ol>
                    {STATUS_HINT[b.status] && <p className="guide-status">{t(STATUS_HINT[b.status])}</p>}
                    {note && <div className="guide-note">{note}</div>}
                    {guideLink(b.id, lang) && <p className="guide-status"><a {...guideLink(b.id, lang)}>{t('guide_full_link')}</a></p>}
                    <div className="guide-format">
                      <span className="guide-format__label">{t(USES_TEMPLATE.has(b.status) ? 'guide_template_lbl' : 'guide_format_lbl')}</span>
                      <ul className="guide-format__cols">
                        {b.fmt.split(' · ').map(col => <li key={col}>{col}</li>)}
                      </ul>
                      <div className="guide-format__actions">
                        {USES_TEMPLATE.has(b.status) && onManualEntry && (
                          <button type="button" className="cx-btn" onClick={e => { e.stopPropagation(); onManualEntry(); }}>
                            <PencilLine size={13} strokeWidth={2} />
                            {t('manual_entry')}
                          </button>
                        )}
                        {b.csvTemplate && <DownloadTemplate template={b.csvTemplate} id={b.id} t={t} />}
                        {b.csvTemplate && <CopyTemplate template={b.csvTemplate} t={t} />}
                        {onImportFile && (
                          <button
                            type="button"
                            className="cx-btn cx-btn--primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              fileInputRef.current?.click();
                            }}
                          >
                            <UploadCloud size={13} strokeWidth={2} />
                            {t('guide_import')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </Accordion.Content>
              </Accordion.Item>
            );
          })}
        </Accordion.Root>
        <p className="guide-credit">{t('broker_icons_credit')}</p>
      </Drawer>
  );
}
