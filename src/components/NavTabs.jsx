import { useState, useEffect } from 'react';
import { useLang } from '../context/LangCtx';
import { usePrivacy } from '../context/PrivacyCtx';
import { Home, BarChart2, TrendingUp, FileText, Eye, EyeOff, Settings } from 'lucide-react';

export function usePlatformHook() {
  const [plat, setPlat] = useState(() => {
    const w = window.innerWidth;
    return w >= 1024 ? 'desktop' : w >= 600 ? 'tablet' : 'mobile';
  });
  useEffect(() => {
    const fn = () => {
      const w = window.innerWidth;
      setPlat(w >= 1024 ? 'desktop' : w >= 600 ? 'tablet' : 'mobile');
    };
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return plat;
}

export default function NavTabs({ active, onChange, onOpenSettings, onBrandClick }) {
  const t = useLang();

  const mainTabs = [
    { id: 'portfolio', label: t('tab_portfolio'), icon: <Home size={20} strokeWidth={1.8} /> },
    { id: 'analyse',   label: t('tab_analyse'),   icon: <BarChart2 size={20} strokeWidth={1.8} /> },
    { id: 'dividenden', label: t('tab_div'),       icon: <TrendingUp size={20} strokeWidth={1.8} /> },
    { id: 'news',      label: t('tab_news'),       icon: <FileText size={20} strokeWidth={1.8} /> },
  ];

  const plat = usePlatformHook();
  const isMobile = plat === 'mobile';
  const { isPrivacyMode, setPrivacyMode } = usePrivacy();

  return (
    <>
      <nav className={`nav nav--${plat}`}>
        <div className="shell nav__inner">
          <div className="nav__brand" onClick={onBrandClick || (() => onChange('portfolio'))} role="button" aria-label="Celex – Zur Startseite">
            <svg className="nav__logo" viewBox="0 0 512 512" fill="none">
              <defs>
                <linearGradient id="cx-mark-g" x1="72" y1="448" x2="440" y2="60" gradientUnits="userSpaceOnUse">
                  <stop offset="0%"   stopColor="#6E8BFF"/>
                  <stop offset="52%"  stopColor="#A855F7"/>
                  <stop offset="100%" stopColor="#E000FF"/>
                </linearGradient>
                <mask id="cx-mark-m">
                  <rect width="512" height="512" fill="white"/>
                  <path d="M 72 448 C 160 448 380 72 440 60" stroke="black" strokeWidth="54" strokeLinecap="round" fill="none"/>
                </mask>
              </defs>
              <path d="M 72 64 L 440 448" stroke="#A1A1AA" strokeOpacity="0.72" strokeWidth="30" strokeLinecap="round" mask="url(#cx-mark-m)"/>
              <path d="M 72 448 C 160 448 380 72 440 60" stroke="url(#cx-mark-g)" strokeWidth="30" strokeLinecap="round"/>
            </svg>
            <span className="nav__name">Celex</span>
          </div>
          
          {!isMobile && (
            <div className="nav__links" role="tablist" aria-label={t('lang') === 'de' ? 'Hauptnavigation' : 'Main navigation'}>
              {mainTabs.map(tab => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active === tab.id}
                  className={`cx-navitem${active === tab.id ? ' cx-navitem--active' : ''}`}
                  onClick={() => onChange(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
          
          <div className="nav__right">
            <button
              onClick={() => setPrivacyMode(!isPrivacyMode)}
              className={`cx-privacy${isPrivacyMode ? ' cx-privacy--on' : ''}`}
              aria-label="Toggle Privacy Mode"
            >
              <span className="cx-privacy__icon">
                {isPrivacyMode ? <EyeOff size={16} /> : <Eye size={16} />}
              </span>
              <span className="cx-privacy__label">{isPrivacyMode ? t('show_values') : t('hide_values')}</span>
              <span className="cx-switch"><span className="cx-switch__thumb" /></span>
            </button>

            <button
              onClick={onOpenSettings}
              className="cx-iconbtn"
              aria-label="Settings"
            >
              <Settings size={20} />
            </button>
          </div>
        </div>
      </nav>

      {isMobile && (
        <div className="mobile-nav" role="tablist" aria-label={t('lang') === 'de' ? 'Mobile Navigation' : 'Mobile navigation'}>
          {mainTabs.map(tab => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active === tab.id}
              className={`mobile-nav__item${active === tab.id ? ' mobile-nav__item--active' : ''}`}
              onClick={() => onChange(tab.id)}
            >
              <div className="mobile-nav__icon">{tab.icon}</div>
              <span className="mobile-nav__label">{tab.label}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
