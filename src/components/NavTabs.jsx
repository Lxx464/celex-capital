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
            <svg className="nav__logo" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M14 8L34 8L86 92L66 92Z" />
              <path d="M22 16L28 16L78 84L72 84Z" />
              <path d="M66 8L86 8L34 92L14 92Z" />
              <path d="M72 16L78 16L28 84L22 84Z" />
            </svg>
            <span className="nav__name">Celex</span>
          </div>
          
          {!isMobile && (
            <div className="nav__links">
              {mainTabs.map(tab => (
                <div
                  key={tab.id}
                  className={`nav__link${active === tab.id ? ' nav__link--active' : ''}`}
                  onClick={() => onChange(tab.id)}
                >
                  {tab.label}
                </div>
              ))}
            </div>
          )}
          
          <div className="nav__right">
            <button
              onClick={() => setPrivacyMode(!isPrivacyMode)}
              className="nav__settings-btn"
              style={{ marginRight: 4 }}
              aria-label="Toggle Privacy Mode"
            >
              {isPrivacyMode ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>

            <button
              onClick={onOpenSettings}
              className="nav__settings-btn"
              aria-label="Settings"
            >
              <Settings size={20} />
            </button>
          </div>
        </div>
      </nav>

      {isMobile && (
        <div className="mobile-nav">
          {mainTabs.map(tab => (
            <div
              key={tab.id}
              className={`mobile-nav__item${active === tab.id ? ' mobile-nav__item--active' : ''}`}
              onClick={() => onChange(tab.id)}
            >
              <div className="mobile-nav__icon">{tab.icon}</div>
              <span className="mobile-nav__label">{tab.label}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
