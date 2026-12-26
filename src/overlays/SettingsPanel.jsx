import { useEffect, useId, useRef, useState } from 'react';
import { useLang } from '../context/LangCtx';
import { Drawer } from '../ui/Overlay';
import { useIsMobile } from '../context/BreakpointCtx';
import { usePortfolio } from '../context/PortfolioCtx';
import { exportPortfolioCSV } from '../lib/csv';
import { readSnapshot } from '../lib/importState';
import { Download, RotateCcw } from 'lucide-react';
import { Button, Switch } from '@heroui/react';
import SlideMark from '../ui/SlideMark';
import { CONSENT_EVENT, readConsent, setConsent } from '../lib/statsConsent';
import '../styles/06-screens/shortcuts.css';

function Group({ title, children, groupRef, focus }) {
  return (
    <section className={`s-set__group${focus ? ' is-focus' : ''}`} ref={groupRef}>
      <h3 className="s-set__group-title">{title}</h3>
      <div className="s-set__card">{children}</div>
    </section>
  );
}

// Statistics run only after consent (lib/statsConsent.js); the switch gives
// or withdraws it for this browser.
function AnalyticsRow({ t }) {
  const [on, setOn] = useState(() => readConsent() === 'granted');
  useEffect(() => {
    const sync = () => setOn(readConsent() === 'granted');
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);
  const change = value => {
    try { setConsent(value); setOn(value); } catch { setOn(false); }
  };
  return (
    <Row label={t('analytics_label')} hint={t('analytics_hint')}>
      <Switch isSelected={on} onChange={change} aria-label={t('analytics_label')}>
        <Switch.Content aria-label={t('analytics_label')}><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content>
      </Switch>
    </Row>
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
  const markId = useId();
  return (
    <div className="cx-seg">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          className={`cx-seg__btn${value === v ? ' cx-seg__btn--on' : ''}`}
          onClick={() => onChange(v)}
        >
          {value === v && <SlideMark id={markId} />}
          {l}
        </button>
      ))}
    </div>
  );
}

export default function SettingsPanel({ open, onClose, settings, onChange, onClearCache, onClearAll, onRestoreSnapshot, onOpenLegal, onOpenBackup, section }) {
  const t = useLang();
  const isMobile = useIsMobile();
  const { holdings } = usePortfolio();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  useEffect(() => { if (!open) { setConfirmDelete(false); setConfirmRestore(false); } }, [open]);
  const set = (key, val) => onChange(s => ({ ...s, [key]: val }));
  const snapshot = typeof window !== 'undefined' ? readSnapshot() : null;

  // Deep link: a caller may open the panel on one group (footer →
  // "data"). Scroll it into view once the drawer is mounted.
  const dataRef = useRef(null);
  useEffect(() => {
    if (!open || section !== 'data' || !dataRef.current) return;
    const id = requestAnimationFrame(() => dataRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    return () => cancelAnimationFrame(id);
  }, [open, section]);

  return (
    <Drawer open={open} onClose={onClose} title={t('settings')}>
      <Group title={t('lang_label')}>
        <Row label={t('lang_label')} hint={t('lang_hint')}>
          <Seg
            options={[['de', t('lang_de')], ['en', t('lang_en')], ['zh', t('lang_zh')]]}
            value={settings.lang}
            onChange={v => set('lang', v)}
          />
        </Row>
        <p className="workspace-note">{t('settings_language_hint')}</p>
      </Group>

      <Group title={t('group_display')}>
        <Row label={t('currency_label')} hint={t('currency_hint')}>
          <Seg
            options={[['EUR', 'EUR €'], ['USD', 'USD $']]}
            value={settings.displayCurrency || 'EUR'}
            onChange={v => set('displayCurrency', v)}
          />
        </Row>
        {/* Density replaces the old theme row. The terminal is dark-only. */}
        {!isMobile && (
          <Row label={t('density')} hint={t('density_hint')}>
            <Seg
              options={[['comfortable', t('density_comfortable')], ['compact', t('density_compact')]]}
              value={settings.density || 'comfortable'}
              onChange={v => set('density', v)}
            />
          </Row>
        )}
        <details className="workspace-details settings-advanced"><summary>{t('settings_advanced')}</summary>
        <Row label={t('default_sort')} hint={t('default_sort_hint')}>
          <Seg
            options={[['value', t('sort_value')], ['return', t('sort_return')], ['gain', t('sort_gain')]]}
            value={settings.defaultSort}
            onChange={v => set('defaultSort', v)}
          />
        </Row>
        <Row label={t('ticker_bar')} hint={t('ticker_bar_hint')}>
          <Switch
            isSelected={!!settings.showTicker}
            onChange={v => set('showTicker', v)}
            aria-label={t('ticker_bar')}
          >
            <Switch.Content aria-label={t('ticker_bar')}><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content>
          </Switch>
        </Row>
        <Row label={t('auto_refresh')} hint={t('auto_refresh_hint')}>
          <Seg
            options={[[0, t('s_off')], [30, '30s'], [60, '60s'], [120, '2m']]}
            value={settings.refreshInterval}
            onChange={v => set('refreshInterval', v)}
          />
        </Row>
        </details>
      </Group>

      <Group title={t('settings_data')} groupRef={dataRef} focus={open && section === 'data'}>
        {snapshot && onRestoreSnapshot && (
          <Row label={t('restore_snapshot')} hint={t('restore_snapshot_hint', { stamp: snapshot.stamp || '—' })}>
            <Button variant="secondary" onPress={() => setConfirmRestore(true)}>
              <RotateCcw size={13} strokeWidth={2} />
              {t('restore_btn')}
            </Button>
          </Row>
        )}
        {snapshot && confirmRestore && <section className="s-set__delete u-stack" aria-labelledby="restore-confirm-title">
          <h3 id="restore-confirm-title">{t('restore_confirm_title')}</h3>
          <p role="alert">{t('restore_confirm_text', { count: snapshot.count, stamp: snapshot.stamp || '—' })}</p>
          <div className="workspace-toolbar"><Button variant="secondary" onPress={() => setConfirmRestore(false)}>{t('cancel')}</Button><Button variant="danger" onPress={() => { onRestoreSnapshot(); setConfirmRestore(false); onClose(); }}>{t('restore_confirm_btn')}</Button></div>
        </section>}
        <Row label={t('ux_csv_export')} hint={t('ux_csv_hint')}>
          <Button variant="secondary" onPress={() => exportPortfolioCSV(holdings)}>
            <Download size={13} strokeWidth={2} />
            {t('export_csv_btn')}
          </Button>
        </Row>
        {onOpenBackup && <Button variant="secondary" onPress={() => { onClose(); onOpenBackup(); }}>{t('ux_backup')}</Button>}
        <AnalyticsRow t={t} />
        <details className="workspace-details settings-maintenance"><summary>{t('settings_maintenance')}</summary>
        <Row label={t('isin_cache')} hint={t('isin_cache_hint')}>
          <Button variant="secondary" onPress={() => { onClearCache(); onClose(); }}>
            {t('clear_cache')}
          </Button>
        </Row>
        <Row label={t('ux_delete_scope')} hint={t('ux_delete_scope_hint')}>
          <Button variant="danger" onPress={() => setConfirmDelete(true)}>
            {t('delete_data_btn')}
          </Button>
        </Row>
        {confirmDelete && <section className="s-set__delete u-stack" aria-labelledby="delete-confirm-title">
          <h3 id="delete-confirm-title">{t('ux_delete_title')}</h3>
          <p role="alert">{t('ux_delete_warning')}</p>
          <div className="workspace-toolbar"><Button variant="secondary" onPress={() => setConfirmDelete(false)}>{t('cancel')}</Button><Button variant="danger" onPress={() => { onClearAll(); setConfirmDelete(false); onClose(); }}>{t('ux_delete_confirm')}</Button></div>
        </section>}
        </details>
      </Group>

      {onOpenLegal && (
        <Group title={t('group_legal')}>
          <Row label={t('privacy_policy')}>
            <Button variant="secondary" onPress={() => { onOpenLegal('privacy'); onClose(); }}>
              {t('open')}
            </Button>
          </Row>
          <Row label={t('terms_of_service')}>
            <Button variant="secondary" onPress={() => { onOpenLegal('terms'); onClose(); }}>
              {t('open')}
            </Button>
          </Row>
          <Row label={t('imprint')}>
            <Button variant="secondary" onPress={() => { onOpenLegal('imprint'); onClose(); }}>
              {t('open')}
            </Button>
          </Row>
        </Group>
      )}
    </Drawer>
  );
}
