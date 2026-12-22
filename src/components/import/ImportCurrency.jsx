import { Button } from '@heroui/react';
import { useLang } from '../../context/LangCtx';
import { IMPORT_CURRENCIES } from '../../lib/importCurrency';
import { fmtNum } from '../../lib/numfmt';

/**
 * Asks which currency the file's amounts are in and says at which rate they
 * become euros. `rates` maps a code to euros per unit: undefined while it
 * loads, null when it could not be loaded.
 */
export default function ImportCurrency({ detected, choice, onChoose, used, rates, onRetry }) {
  const t = useLang();
  const names = new Intl.DisplayNames([t('lang')], { type: 'currency' });
  const codes = [...new Set([...IMPORT_CURRENCIES, ...detected.codes])];
  const label = code => { try { return `${code} – ${names.of(code)}`; } catch { return code; } };
  const foreign = used.filter(code => code !== 'EUR');
  const failed = foreign.some(code => rates[code] === null), loading = foreign.some(code => rates[code] === undefined);
  return <>
    <label className="u-stack">{t('ip_currency')}
      <select className="cx-input" value={choice} onChange={e => onChoose(e.target.value)}>
        {choice === '' && <option value="" disabled>{t('ip_currency_choose')}</option>}
        {detected.codes.length > 1 && <option value="file">{t('ip_currency_file', { list: detected.codes.join(', ') })}</option>}
        {codes.map(code => <option key={code} value={code}>{label(code)}</option>)}
      </select>
    </label>
    {choice === '' && <p className="workspace-note" role="note">{t('ip_currency_ask')}</p>}
    {failed ? <div className="workspace-note" role="alert"><p>{t('ip_currency_failed')}</p><Button variant="secondary" onPress={onRetry}>{t('ip_currency_retry')}</Button></div>
      : loading ? <p className="workspace-note" role="status">{t('ip_currency_loading')}</p>
      : foreign.length > 0 && <p className="workspace-note" role="note">{t('ip_currency_note', { rates: foreign.map(code => `1 € = ${fmtNum(1 / rates[code], 4)} ${code}`).join(' · ') })}</p>}
  </>;
}
