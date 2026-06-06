import { useLang } from '../context/LangCtx';
import { saveSettings } from '../lib/settings';
import { X } from 'lucide-react';

export default function SettingsPanel({ open, onClose, settings, onChange, onClearCache, onClearAll }) {
  const t = useLang();
  const set = (key, val) => { const next = { ...settings, [key]: val }; onChange(next); saveSettings(next); };
  
  return (
    <>
      <div className={`sheet-backdrop${open ? ' sheet-backdrop--open' : ''}`} onClick={onClose} />
      <div className={`settings-sheet${open ? ' settings-sheet--open' : ''}`}>
        <div className="settings-sheet__header">
          <span className="settings-sheet__title">{t('settings')}</span>
          <button className="settings-sheet__close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        
        <div className="settings-sheet__body">
          {/* Language Selection */}
          <div className="s-section">
            <div className="s-row">
              <span className="s-label">{t('lang_label')}</span>
              <div className="segmented-control">
                <button
                  className={`segmented-btn${settings.lang==='de'?' segmented-btn--active':''}`}
                  onClick={() => set('lang','de')}
                >
                  {t('lang_de')}
                </button>
                <button
                  className={`segmented-btn${settings.lang==='en'?' segmented-btn--active':''}`}
                  onClick={() => set('lang','en')}
                >
                  {t('lang_en')}
                </button>
                <button
                  className={`segmented-btn${settings.lang==='zh'?' segmented-btn--active':''}`}
                  onClick={() => set('lang','zh')}
                >
                  {t('lang_zh')}
                </button>
              </div>
            </div>
          </div>

          {/* Display Currency */}
          <div className="s-section">
            <div className="s-row">
              <span className="s-label">{t('currency_label')}</span>
              <div className="segmented-control">
                <button
                  className={`segmented-btn${(settings.displayCurrency||'EUR')==='EUR'?' segmented-btn--active':''}`}
                  onClick={() => set('displayCurrency','EUR')}
                >EUR €</button>
                <button
                  className={`segmented-btn${settings.displayCurrency==='USD'?' segmented-btn--active':''}`}
                  onClick={() => set('displayCurrency','USD')}
                >USD $</button>
              </div>
            </div>
          </div>

          {/* Auto Refresh */}
          <div className="s-section">
            <div className="s-row">
              <span className="s-label">{t('auto_refresh')}</span>
              <div className="segmented-control">
                {[[0,t('s_off')],[30,'30s'],[60,'60s'],[120,'2m']].map(([v,l]) => (
                  <button 
                    key={v} 
                    className={`segmented-btn${settings.refreshInterval===v?' segmented-btn--active':''}`} 
                    onClick={() => set('refreshInterval',v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Default Sort */}
          <div className="s-section">
            <div className="s-row">
              <span className="s-label">{t('default_sort')}</span>
              <div className="segmented-control">
                {[['value',t('sort_value')],['return',t('sort_return')],['gain',t('sort_gain')]].map(([v,l]) => (
                  <button 
                    key={v} 
                    className={`segmented-btn${settings.defaultSort===v?' segmented-btn--active':''}`} 
                    onClick={() => set('defaultSort',v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ticker Toggle */}
          <div className="s-section">
            <div className="s-row">
              <span className="s-label">{t('ticker_bar')}</span>
              <button
                className={`s-toggle${settings.showTicker?' s-toggle--on':''}`}
                onClick={() => set('showTicker',!settings.showTicker)}
                aria-label={t('ticker_bar')}
                aria-pressed={settings.showTicker}
              >
                <div className="s-toggle__knob" />
              </button>
            </div>
          </div>

          {/* Appearance / Theme */}
          <div className="s-section">
            <div className="s-row">
              <span className="s-label">{t('appearance')}</span>
              <div className="segmented-control">
                {[['light',t('light')],['dark',t('dark')],['auto',t('auto')]].map(([v,l]) => (
                  <button 
                    key={v} 
                    className={`segmented-btn${(settings.theme||'auto')===v?' segmented-btn--active':''}`} 
                    onClick={() => set('theme',v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="s-divider" />

          {/* ISIN Cache */}
          <div className="s-section">
            <div className="s-row">
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="s-label">{t('isin_cache')}</span>
                <span className="s-hint">{t('isin_cache_hint')}</span>
              </div>
              <button className="s-action-btn" onClick={() => { onClearCache(); onClose(); }}>
                {t('clear_cache')}
              </button>
            </div>
          </div>

          {/* Delete Portfolio */}
          <div className="s-section">
            <div className="s-row">
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="s-label" style={{ color: 'var(--red)' }}>{t('delete_portfolio')}</span>
                <span className="s-hint">{t('delete_data_hint')}</span>
              </div>
              <button 
                className="s-action-btn" 
                style={{ color: 'var(--red)', borderColor: 'rgba(192,57,43,0.2)', background: 'rgba(192,57,43,0.05)' }}
                onClick={() => { onClearAll(); onClose(); }}
              >
                {t('delete_data_btn')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
