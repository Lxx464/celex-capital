import { useState, useContext, useEffect, useRef } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { useLang, LangCtx } from '../context/LangCtx';
import { BROKER_GUIDES } from '../lib/brokerGuides';
import { ChevronRight, Copy, Check, UploadCloud } from 'lucide-react';
import { Drawer } from '../ui/Overlay';

// Brand tiles are rendered locally. An earlier version fetched favicons
// from google.com/s2/favicons, which leaked the visitor's broker choice to
// a third party — the exact opposite of the product's privacy promise.
const BROKER_DOMAINS = {
  zero: 'finanzen.net-zero.net',
  scalable: 'scalable.capital',
  tr: 'traderepublic.com',
  smartbroker: 'smartbrokerplus.de',
  flatex: 'flatex.de',
  degiro: 'degiro.com',
  comdirect: 'comdirect.de',
  dkb: 'dkb.de',
  ing: 'ing.de',
  consorsbank: 'consorsbank.de',
  robinhood: 'robinhood.com',
  fidelity: 'fidelity.com',
  schwab: 'schwab.com',
  ibkr: 'interactivebrokers.com',
  webull: 'webull.com',
  etrade: 'etrade.com',
  vanguard: 'vanguard.com',
  merrill: 'merrilledge.com',
  revolut: 'revolut.com',
  trading212: 'trading212.com',
  etoro: 'etoro.com',
  lightyear: 'lightyear.com',
  saxo: 'home.saxo',
  xtb: 'xtb.com',
  tiger: 'tigerbrokers.com',
  futu: 'futunn.com',
};

function BrokerIcon({ id, name }) {
  const [failed, setFailed] = useState(false);
  const domain = BROKER_DOMAINS[id];

  if (!domain || failed) {
    return (
      <span className="guide-broker__icon">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      </span>
    );
  }

  return (
    <span className="guide-broker__icon">
      <img
        src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`}
        alt={name}
        width="24"
        height="24"
        loading="lazy"
        decoding="async"
        className="guide-broker__logo"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

function CopyTemplate({ template, t }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(template);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      className="guide-format__copy-btn"
      title="Copy CSV header row to clipboard"
    >
      {copied ? (
        <>
          <Check size={11} strokeWidth={3} className="guide-format__copied" />
          <span className="guide-format__copied-label">{t('copied')}</span>
        </>
      ) : (
        <>
          <Copy size={11} strokeWidth={2.5} />
          <span>{t('copy')}</span>
        </>
      )}
    </button>
  );
}

export default function GuidePanel({ open, onClose, initialBroker, onImportFile }) {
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
            accept=".csv,text/csv,text/plain,application/vnd.ms-excel"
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
              {t('guide_tab_de')}
            </button>
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='us'?' cx-seg__btn--on':''}`}
              onClick={() => handleTabChange('us')}
            >
              {t('guide_tab_us')}
            </button>
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='intl'?' cx-seg__btn--on':''}`}
              onClick={() => handleTabChange('intl')}
            >
              {t('guide_tab_intl')}
            </button>
          </div>
        </div>

        <Accordion.Root
          type="single"
          collapsible
          value={expandedBroker || ''}
          onValueChange={val => setExpandedBroker(val || null)}
          className="guide-body"
        >
          {brokers.map(b => {
            const steps = lang === 'en' ? b.en : b.de;
            const note = lang === 'en' ? b.noteEN : b.noteDE;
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
                      <BrokerIcon id={b.id} name={b.name} />
                      <span className="guide-broker__name">{b.name}</span>
                      <ChevronRight size={14} strokeWidth={2} className="guide-broker__chevron-icon" />
                    </span>
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="guide-broker__content">
                  <div className="guide-broker__inner">
                    <ol className="guide-steps">
                      {steps.map((step, i) => <li key={i} className="guide-step">{step}</li>)}
                    </ol>
                    <div className="guide-format">
                      <div className="guide-format__left">
                        <span className="guide-format__label">{t('guide_format_lbl')}</span>
                        <span className="guide-format__val">{b.fmt}</span>
                      </div>
                      <div className="guide-format__actions">
                        {b.csvTemplate && <CopyTemplate template={b.csvTemplate} t={t} />}
                        {onImportFile && (
                          <button
                            type="button"
                            className="guide-format__upload-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              fileInputRef.current?.click();
                            }}
                            title={t('import_csv')}
                          >
                            <UploadCloud size={12} strokeWidth={2.5} />
                            <span>{t('import_csv')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    {note && <div className="guide-note">{note}</div>}
                  </div>
                </Accordion.Content>
              </Accordion.Item>
            );
          })}
        </Accordion.Root>
      </Drawer>
  );
}
