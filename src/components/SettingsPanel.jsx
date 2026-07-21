import { useState } from 'react';
import { useLang } from '../context/LangCtx';
import { saveSettings } from '../lib/settings';
import { X, Globe, Sliders, Database, UserCircle } from 'lucide-react';
import AccountPanel from './AccountPanel';

export default function SettingsPanel({ open, onClose, settings, onChange, onClearCache, onClearAll, session, onSessionChange, syncStatus }) {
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
          {/* GROUP 0: ACCOUNT */}
          <div className="s-group-header">
            <UserCircle size={13} strokeWidth={2.5} />
            <span>{t('account_title')}</span>
          </div>
          <AccountPanel session={session} onSessionChange={onSessionChange} syncStatus={syncStatus} />

          {/* GROUP 1: PREFERENCES */}
          <div className="s-group-header">
            <Globe size={13} strokeWidth={2.5} />
            <span>{t('lang') === 'de' ? 'Allgemeine Präferenzen' : 'General Preferences'}</span>
          </div>

          {/* Language Selection */}
          <div className="s-section">
            <div className="s-row">
              <div className="s-label-wrap">
                <span className="s-label">{t('lang_label')}</span>
                <span className="s-hint">{t('lang') === 'de' ? 'Sprache der Benutzeroberfläche.' : 'Preferred interface language.'}</span>
              </div>
              <div className="cx-seg">
                <button
                  className={`cx-seg__btn${settings.lang==='de'?' cx-seg__btn--active':''}`}
                  onClick={() => set('lang','de')}
                >
                  {t('lang_de')}
                </button>
                <button
                  className={`cx-seg__btn${settings.lang==='en'?' cx-seg__btn--active':''}`}
                  onClick={() => set('lang','en')}
                >
                  {t('lang_en')}
                </button>
                <button
                  className={`cx-seg__btn${settings.lang==='zh'?' cx-seg__btn--active':''}`}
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
              <div className="s-label-wrap">
                <span className="s-label">{t('currency_label')}</span>
                <span className="s-hint">{t('lang') === 'de' ? 'Live-Umrechnung von Fremdwährungen.' : 'Live conversion of foreign assets.'}</span>
              </div>
              <div className="cx-seg">
                <button
                  className={`cx-seg__btn${(settings.displayCurrency||'EUR')==='EUR'?' cx-seg__btn--active':''}`}
                  onClick={() => set('displayCurrency','EUR')}
                >EUR €</button>
                <button
                  className={`cx-seg__btn${settings.displayCurrency==='USD'?' cx-seg__btn--active':''}`}
                  onClick={() => set('displayCurrency','USD')}
                >USD $</button>
              </div>
            </div>
          </div>

          {/* Appearance / Theme */}
          <div className="s-section">
            <div className="s-row">
              <div className="s-label-wrap">
                <span className="s-label">{t('appearance')}</span>
                <span className="s-hint">{t('lang') === 'de' ? 'Farbschema der Benutzeroberfläche.' : 'Application color scheme.'}</span>
              </div>
              <div className="cx-seg">
                {[['light',t('light')],['dark',t('dark')],['auto',t('auto')]].map(([v,l]) => (
                  <button
                    key={v}
                    className={`cx-seg__btn${(settings.theme||'auto')===v?' cx-seg__btn--active':''}`}
                    onClick={() => set('theme',v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* GROUP 2: DASHBOARD */}
          <div className="s-group-header">
            <Sliders size={13} strokeWidth={2.5} />
            <span>{t('lang') === 'de' ? 'Dashboard & Anzeige' : 'Dashboard & Display'}</span>
          </div>

          {/* Default Sort */}
          <div className="s-section">
            <div className="s-row">
              <div className="s-label-wrap">
                <span className="s-label">{t('default_sort')}</span>
                <span className="s-hint">{t('lang') === 'de' ? 'Standardmäßige Reihung deiner Bestände.' : 'Initial ordering of position rows.'}</span>
              </div>
              <div className="cx-seg">
                {[['value',t('sort_value')],['return',t('sort_return')],['gain',t('sort_gain')]].map(([v,l]) => (
                  <button
                    key={v}
                    className={`cx-seg__btn${settings.defaultSort===v?' cx-seg__btn--active':''}`}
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
              <div className="s-label-wrap">
                <span className="s-label">{t('ticker_bar')}</span>
                <span className="s-hint">{t('lang') === 'de' ? 'Laufende Marktübersichtsleiste oben.' : 'Running market watch bar at the top.'}</span>
              </div>
              <button
                className={`cx-switch${settings.showTicker ? ' cx-switch--on' : ''}`}
                onClick={() => set('showTicker', !settings.showTicker)}
                aria-label={t('ticker_bar')}
                aria-pressed={settings.showTicker}
              >
                <div className="cx-switch__thumb" />
              </button>
            </div>
          </div>

          {/* Auto Refresh */}
          <div className="s-section">
            <div className="s-row">
              <div className="s-label-wrap">
                <span className="s-label">{t('auto_refresh')}</span>
                <span className="s-hint">{t('lang') === 'de' ? 'Aktualisierungsrate für Kurse im Hintergrund.' : 'Background sync interval for market prices.'}</span>
              </div>
              <div className="cx-seg">
                {[[0,t('s_off')],[30,'30s'],[60,'60s'],[120,'2m']].map(([v,l]) => (
                  <button
                    key={v}
                    className={`cx-seg__btn${settings.refreshInterval===v?' cx-seg__btn--active':''}`}
                    onClick={() => set('refreshInterval',v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* GROUP 3: DATA MANAGEMENT */}
          <div className="s-group-header">
            <Database size={13} strokeWidth={2.5} />
            <span>{t('lang') === 'de' ? 'Daten & Speicher' : 'Data & Cache'}</span>
          </div>

          {/* ISIN Cache */}
          <div className="s-section">
            <div className="s-row">
              <div className="s-label-wrap">
                <span className="s-label">{t('isin_cache')}</span>
                <span className="s-hint">{t('isin_cache_hint')}</span>
              </div>
              <button className="cx-btn cx-btn--secondary" onClick={() => { onClearCache(); onClose(); }}>
                {t('clear_cache')}
              </button>
            </div>
          </div>

          {/* Delete Portfolio */}
          <div className="s-section s-section--noborder">
            <div className="s-row">
              <div className="s-label-wrap">
                <span className="s-label s-label--danger">{t('delete_portfolio')}</span>
                <span className="s-hint">{t('delete_data_hint')}</span>
              </div>
              <button
                className="cx-btn cx-btn--danger"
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
