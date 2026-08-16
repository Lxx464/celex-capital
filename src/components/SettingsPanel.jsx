import { useLang } from '../context/LangCtx';
import { Drawer } from '../ui/Overlay';
import { useIsMobile } from '../context/BreakpointCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { exportPortfolioCSV } from '../lib/csv';
import { Download } from 'lucide-react';

function Group({ title, children }) {
  return (
    <section className="s-set__group">
      <h3 className="s-set__group-title">{title}</h3>
      {children}
    </section>
  );
}

function Row({ label, hint, children }) {
  return (
    <div className="row">
      <div className="u-stack s-set__labels">
        <span className="row__label">{label}</span>
        {hint && <span className="row__hint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Seg({ options, value, onChange }) {
  return (
    <div className="cx-seg">
      {options.map(([v, l]) => (
        <button
          key={v}
          className={`cx-seg__btn${value === v ? ' cx-seg__btn--on' : ''}`}
          onClick={() => onChange(v)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export default function SettingsPanel({ open, onClose, settings, onChange, onClearCache, onClearAll, onOpenLegal }) {
  const t = useLang();
  const isMobile = useIsMobile();
  const { holdings } = usePortfolio();
  const set = (key, val) => onChange(s => ({ ...s, [key]: val }));
  const de = t('lang') === 'de';

  return (
    <Drawer open={open} onClose={onClose} title={t('settings')}>
      <Group title={de ? 'Allgemeine Präferenzen' : 'General preferences'}>
        <Row label={t('lang_label')} hint={de ? 'Sprache der Benutzeroberfläche.' : 'Interface language.'}>
          <Seg
            options={[['de', t('lang_de')], ['en', t('lang_en')], ['zh', t('lang_zh')]]}
            value={settings.lang}
            onChange={v => set('lang', v)}
          />
        </Row>
        <Row label={t('currency_label')} hint={de ? 'Live-Umrechnung von Fremdwährungen.' : 'Live conversion of foreign assets.'}>
          <Seg
            options={[['EUR', 'EUR €'], ['USD', 'USD $']]}
            value={settings.displayCurrency || 'EUR'}
            onChange={v => set('displayCurrency', v)}
          />
        </Row>
        {/* Density replaces the old theme row. The terminal is dark-only. */}
        {!isMobile && (
          <Row label={t('density')} hint={de ? 'Zeilenhöhe und Textgröße der Tabellen.' : 'Row height and text size in tables.'}>
            <Seg
              options={[['comfortable', t('density_comfortable')], ['compact', t('density_compact')]]}
              value={settings.density || 'comfortable'}
              onChange={v => set('density', v)}
            />
          </Row>
        )}
      </Group>

      <Group title={de ? 'Anzeige' : 'Display'}>
        <Row label={t('default_sort')} hint={de ? 'Standardreihung deiner Bestände.' : 'Initial ordering of position rows.'}>
          <Seg
            options={[['value', t('sort_value')], ['return', t('sort_return')], ['gain', t('sort_gain')]]}
            value={settings.defaultSort}
            onChange={v => set('defaultSort', v)}
          />
        </Row>
        <Row label={t('ticker_bar')} hint={de ? 'Laufende Marktleiste über dem Inhalt.' : 'Running market band above the content.'}>
          <button
            className={`cx-switch${settings.showTicker ? ' cx-switch--on' : ''}`}
            onClick={() => set('showTicker', !settings.showTicker)}
            aria-label={t('ticker_bar')}
            aria-pressed={!!settings.showTicker}
          />
        </Row>
        <Row label={t('auto_refresh')} hint={de ? 'Aktualisierungsrate für Kurse.' : 'Background sync interval for prices.'}>
          <Seg
            options={[[0, t('s_off')], [30, '30s'], [60, '60s'], [120, '2m']]}
            value={settings.refreshInterval}
            onChange={v => set('refreshInterval', v)}
          />
        </Row>
      </Group>

      <Group title={de ? 'Daten & Speicher' : 'Data & cache'}>
        <Row label={t('export_backup')} hint={de ? 'Exportiert deine Bestände als CSV-Datei.' : 'Export your holdings as a CSV file.'}>
          <button className="cx-btn" onClick={() => exportPortfolioCSV(holdings)}>
            <Download size={13} strokeWidth={2} />
            {t('export_csv_btn')}
          </button>
        </Row>
        <Row label={t('isin_cache')} hint={t('isin_cache_hint')}>
          <button className="cx-btn" onClick={() => { onClearCache(); onClose(); }}>
            {t('clear_cache')}
          </button>
        </Row>
        <Row label={t('delete_portfolio')} hint={t('delete_data_hint')}>
          <button className="cx-btn cx-btn--danger" onClick={() => { onClearAll(); onClose(); }}>
            {t('delete_data_btn')}
          </button>
        </Row>
      </Group>

      {onOpenLegal && (
        <Group title={de ? 'Rechtliches' : 'Legal'}>
          <Row label={t('privacy_policy')}>
            <button className="cx-btn" onClick={() => { onOpenLegal('privacy'); onClose(); }}>
              {t('privacy_policy')}
            </button>
          </Row>
          <Row label={t('terms_of_service')}>
            <button className="cx-btn" onClick={() => { onOpenLegal('terms'); onClose(); }}>
              {t('terms_of_service')}
            </button>
          </Row>
          <Row label={t('imprint')}>
            <button className="cx-btn" onClick={() => { onOpenLegal('imprint'); onClose(); }}>
              {t('imprint')}
            </button>
          </Row>
        </Group>
      )}
    </Drawer>
  );
}
