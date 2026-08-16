import { useState, useContext } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import { useLang, LangCtx } from '../context/LangCtx';
import { BROKER_GUIDES } from '../lib/brokerGuides';
import { ChevronRight, Copy, Check } from 'lucide-react';
import { Drawer } from '../ui/Overlay';

// Brand tiles are rendered locally. An earlier version fetched favicons
// from google.com/s2/favicons, which leaked the visitor's broker choice to
// a third party — the exact opposite of the product's privacy promise.
function BrokerIcon({ id, name }) {
  const icons = {
    zero: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#FFB000" />
        <circle cx="11" cy="11" r="5.5" stroke="#1A1A1A" strokeWidth="2.2" fill="none" />
      </svg>
    ),
    scalable: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#111111" />
        <path d="M5 14L10 8L13 11L17 6" stroke="#00F5D4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 17L10 11L13 14L17 9" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" />
      </svg>
    ),
    tr: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#1A1A1A" />
        <path d="M6 7H16M11 7V16M13 10L16 16" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    smartbroker: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#003B5C" />
        <path d="M7 11H15M11 7V15" stroke="#00D2FF" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
    flatex: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#0052CC" />
        <path d="M7 6H15M7 11H13M7 6V16" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
    degiro: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#002349" />
        <path d="M7 6H11C13.7614 6 16 8.23858 16 11C16 13.7614 13.7614 16 11 16H7V6Z" fill="#FFC700" />
        <path d="M9.5 8.5H11C12.3807 8.5 13.5 9.61929 13.5 11C13.5 12.3807 12.3807 13.5 11 13.5H9.5V8.5Z" fill="#002349" />
      </svg>
    ),
    comdirect: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#DFE600" />
        <rect x="5.5" y="5.5" width="11" height="11" rx="2" fill="#1D3516" />
      </svg>
    ),
    dkb: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#009EE3" />
        <path d="M6 6H10C12 6 13 7 13 8.5C13 10 12 11 10 11H6V6ZM6 11H10.5C12.5 11 13.5 12 13.5 13.5C13.5 15 12.5 16 10.5 16H6V11Z" fill="#FFFFFF" fillRule="evenodd" />
      </svg>
    ),
    ing: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#FF6600" />
        <path d="M7 6H9.5V16H7V6ZM11 10.5L14.5 6H17.5L13.5 11L17.5 16H14.5L11 11.5V16H11V10.5Z" fill="#FFFFFF" />
      </svg>
    ),
    consorsbank: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#E3001B" />
        <path d="M15 8C14 6.8 12.6 6 11 6C8.2 6 6 8.2 6 11C6 13.8 8.2 16 11 16C12.6 16 14 15.2 15 14" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    robinhood: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#00C805" />
        <path d="M11 5C11 5 15 9 15 13C15 15.2 13.2 17 11 17C8.8 17 7 15.2 7 13C7 9 11 5 11 5Z" fill="#FFFFFF" />
        <path d="M11 5V17" stroke="#00C805" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
    fidelity: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#003D7B" />
        <polygon points="11,5 16,16 6,16" fill="#00AA55" />
        <polygon points="11,7 14.5,15 7.5,15" fill="#FFC700" />
      </svg>
    ),
    schwab: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#00A0DF" />
        <path d="M14.5 8C14 7 12.8 6.2 11.2 6.2C9.2 6.2 7.8 7.4 7.8 9C7.8 10.4 8.8 11.2 10.5 11.6L12 12C13.2 12.3 13.8 12.9 13.8 13.8C13.8 14.9 12.5 15.8 10.8 15.8C9 15.8 7.5 14.8 7 13.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
    ibkr: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#BF0000" />
        <path d="M6 6H9V16H6V6ZM10.5 6H13.5C15 6 16 7 16 8.5C16 9.5 15.3 10.3 14.2 10.7C15.5 11.1 16.5 12.1 16.5 13.5C16.5 15 15.2 16 13.5 16H10.5V6Z" fill="#FFFFFF" />
      </svg>
    ),
    webull: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#005CB9" />
        <path d="M5 8L8.5 15L11 10L13.5 15L17 8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    etrade: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#1C2541" />
        <path d="M6 7H14M6 11H12M6 15H15" stroke="#6C5CE7" strokeWidth="2" strokeLinecap="round" />
        <path d="M16 6L18 9L15 11L18 13L16 16" stroke="#00B894" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    vanguard: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#8B0000" />
        <path d="M6 6L11 16L16 6" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    merrill: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#BE0000" />
        <path d="M6 16V6L11 12L16 6V16" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    revolut: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#191C1F" />
        <path d="M7 6H12C14 6 15.5 7.2 15.5 9C15.5 10.5 14.3 11.6 12.8 11.9L16 16H13L10.2 12H9.5V16H7V6ZM9.5 8V10.2H11.8C12.5 10.2 13 9.7 13 9.1C13 8.5 12.5 8 11.8 8H9.5Z" fill="#FFFFFF" />
      </svg>
    ),
    trading212: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#1CB85B" />
        <text x="11" y="15" fontSize="9" fontWeight="800" fill="#FFFFFF" textAnchor="middle" fontFamily="sans-serif">212</text>
      </svg>
    ),
    etoro: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#6DC066" />
        <path d="M7 11.5C7 9 9 7 11.5 7C14 7 16 9 16 11.5V16H13.5V11.5C13.5 10.4 12.6 9.5 11.5 9.5C10.4 9.5 9.5 10.4 9.5 11.5V16H7V11.5Z" fill="#FFFFFF" />
        <path d="M14 6L17 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    lightyear: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#1A1A2E" />
        <path d="M8 6V15H15" stroke="#F5C518" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    saxo: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#0033A0" />
        <path d="M6 6L16 16M16 6L6 16" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
    xtb: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#E8000D" />
        <path d="M6 6L16 16M16 6L6 16" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
    tiger: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#F5820D" />
        <path d="M6 14C6 10 11 6 11 6C11 6 16 10 16 14C16 16 13.8 17 11 17C8.2 17 6 16 6 14Z" fill="#1A1A1A" />
        <circle cx="9" cy="12" r="1" fill="#FFF" />
        <circle cx="13" cy="12" r="1" fill="#FFF" />
      </svg>
    ),
    futu: (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect width="22" height="22" rx="4" fill="#F0841C" />
        <path d="M6 15C6 11 9 8 11 8C13 8 16 11 16 15" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M8 8L6 5M14 8L16 5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  };

  const fallback = (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <rect width="22" height="22" rx="4" fill="#475569" />
      <path d="M7 6H13L16 9V16H7V6Z" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
      <path d="M12 6V9H15" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );

  return (
    <span className="guide-broker__icon">
      {icons[id] || fallback}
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
          <span className="guide-format__copied-label">{t('lang') === 'de' ? 'Kopiert!' : 'Copied!'}</span>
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
      <Drawer open={open} onClose={onClose} title={t('guide_title')}>
        
        <div className="s-section s-section--flush-bottom">
          <div className="cx-seg cx-seg--full">
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='de'?' cx-seg__btn--on':''}`}
              onClick={() => setTab('de')}
            >
              {t('guide_tab_de')}
            </button>
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='us'?' cx-seg__btn--on':''}`}
              onClick={() => setTab('us')}
            >
              {t('guide_tab_us')}
            </button>
            <button
              className={`cx-seg__btn cx-seg__btn--flex${tab==='intl'?' cx-seg__btn--on':''}`}
              onClick={() => setTab('intl')}
            >
              {t('guide_tab_intl')}
            </button>
          </div>
        </div>

        <Accordion.Root type="single" collapsible className="guide-body">
          {brokers.map(b => {
            const steps = lang === 'en' ? b.en : b.de;
            const note = lang === 'en' ? b.noteEN : b.noteDE;
            return (
              <Accordion.Item key={b.id} value={b.id} className="guide-broker">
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
                      {b.csvTemplate && <CopyTemplate template={b.csvTemplate} t={t} />}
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
