import { useState, useContext } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { useLang, LangCtx } from '../context/LangCtx';
import { BROKER_GUIDES } from '../lib/brokerGuides';
import { ChevronRight, X, Copy, Check } from 'lucide-react';

const BROKER_DOMAINS = {
  zero: 'finanzen.net',
  scalable: 'scalable.capital',
  tr: 'traderepublic.com',
  smartbroker: 'smartbrokerplus.de',
  flatex: 'flatex.de',
  degiro: 'degiro.com',
  comdirect: 'comdirect.de',
  dkb: 'dkb.de',
  ing: 'ing.de',
  'generic-de': 'google.com',
  robinhood: 'robinhood.com',
  fidelity: 'fidelity.com',
  schwab: 'schwab.com',
  ibkr: 'interactivebrokers.com',
  webull: 'webull.com',
  'generic-us': 'google.com'
};

function BrokerIcon({ id, name }) {
  const [error, setError] = useState(false);
  const domain = BROKER_DOMAINS[id];
  
  const brands = {
    zero: { bg: '#FFB000', c: '#1A1A1A', t: 'Z' },
    scalable: { bg: '#111111', c: '#ffffff', t: 'S' },
    tr: { bg: '#1A1A1A', c: '#ffffff', t: 'T' },
    smartbroker: { bg: '#003B5C', c: '#ffffff', t: 'S' },
    flatex: { bg: '#0052CC', c: '#ffffff', t: 'F' },
    degiro: { bg: '#002349', c: '#ffffff', t: 'D' },
    comdirect: { bg: '#DFE600', c: '#1D3516', t: 'C' },
    dkb: { bg: '#009EE3', c: '#ffffff', t: 'D' },
    ing: { bg: '#FF6600', c: '#ffffff', t: 'I' },
    'generic-de': { bg: '#86868b', c: '#ffffff', t: 'C' },
    robinhood: { bg: '#00C805', c: '#ffffff', t: 'R' },
    fidelity: { bg: '#003D7B', c: '#ffffff', t: 'F' },
    schwab: { bg: '#00A0DF', c: '#ffffff', t: 'S' },
    ibkr: { bg: '#BF0000', c: '#ffffff', t: 'I' },
    webull: { bg: '#005CB9', c: '#ffffff', t: 'W' },
    'generic-us': { bg: '#86868b', c: '#ffffff', t: 'C' },
  };

  if (!error && domain) {
    return (
      <div className="guide-broker__logo-wrap">
        <img
          src={`https://www.google.com/s2/favicons?sz=128&domain=${domain}`}
          alt={name}
          className="guide-broker__logo"
          width="32"
          height="32"
          loading="lazy"
          onError={() => setError(true)}
        />
      </div>
    );
  }

  const b = brands[id] || { bg: '#eeeeef', c: '#86868b', t: name.charAt(0) };
  return (
    <div className="guide-broker__icon" style={{ backgroundColor: b.bg, color: b.c }}>
      {b.t}
    </div>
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
          <Check size={11} strokeWidth={3} style={{ color: 'var(--up)' }} />
          <span style={{ color: 'var(--up)', fontWeight: 700 }}>{t('lang') === 'de' ? 'Kopiert!' : 'Copied!'}</span>
        </>
      ) : (
        <>
          <Copy size={11} strokeWidth={2.5} />
          <span>{t('lang') === 'de' ? 'Kopieren' : 'Copy'}</span>
        </>
      )}
    </button>
  );
}

export default function GuidePanel({ open, onClose }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const [tab, setTab] = useState('de');
  const brokers = BROKER_GUIDES.filter(b => b.cat === tab);

  return (
    <>
      <div className={`sheet-backdrop${open ? ' sheet-backdrop--open' : ''}`} onClick={onClose} />
      <div className={`settings-sheet guide-panel${open ? ' settings-sheet--open' : ''}`}>
        <div className="settings-sheet__handle" />
        <div className="settings-sheet__header">
          <span className="settings-sheet__title">{t('guide_title')}</span>
          <button className="settings-sheet__close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        
        <div className="s-section" style={{ paddingBottom: 0 }}>
          <div className="cx-seg" style={{ width: '100%' }}>
            <button
              className={`cx-seg__btn${tab==='de'?' cx-seg__btn--active':''}`}
              style={{ flex: 1 }}
              onClick={() => setTab('de')}
            >
              {t('guide_tab_de')}
            </button>
            <button
              className={`cx-seg__btn${tab==='us'?' cx-seg__btn--active':''}`}
              style={{ flex: 1 }}
              onClick={() => setTab('us')}
            >
              {t('guide_tab_us')}
            </button>
          </div>
        </div>

        <Accordion.Root type="single" collapsible className="guide-body settings-sheet__body">
          {brokers.map(b => {
            const steps = lang === 'en' ? b.en : b.de;
            const note = lang === 'en' ? b.noteEN : b.noteDE;
            return (
              <Accordion.Item key={b.id} value={b.id} className="guide-broker">
                <Accordion.Header>
                  <Accordion.Trigger className="guide-broker__head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <BrokerIcon id={b.id} name={b.name} />
                      <span className="guide-broker__name">{b.name}</span>
                    </div>
                    <span className="guide-broker__chevron-icon">
                      <ChevronRight size={16} strokeWidth={2.5} />
                    </span>
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="guide-broker__content">
                  <div className="guide-broker__inner">
                    <ol className="guide-steps">
                      {steps.map((step, i) => <li key={i} className="guide-step">{step}</li>)}
                    </ol>
                    <div className="guide-format" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="guide-format__label">{t('guide_format_lbl')}</span>
                        <span className="guide-format__val">{b.fmt}</span>
                      </div>
                      {b.csvTemplate && <CopyTemplate template={b.csvTemplate} t={t} />}
                    </div>
                    {note && <div className="guide-note">{note}</div>}
                  </div>
                </Accordion.Content>
              </Accordion.Item>
            );
          })}
        </Accordion.Root>
      </div>
    </>
  );
}
