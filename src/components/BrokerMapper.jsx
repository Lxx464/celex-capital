import { useState } from 'react';
import { Button } from '@heroui/react';
import { useLang } from '../context/LangCtx';
import { useWorkspaceState } from '../hooks/useWorkspaceState';
import { defaultMapping, mappedTransactions, TX_FIELDS } from '../lib/brokerMapping';
import ImportProblems from './ImportProblems';
import { useFormDraft } from '../hooks/useFormDraft';

export default function BrokerMapper({ csv, onMapped, onCancel }) {
  const t = useLang();
  const [profiles, setProfiles, storageError] = useWorkspaceState('broker.profiles', {}, v => v && typeof v === 'object' && !Array.isArray(v));
  const [profile, setProfile] = useState(() => profiles[csv.signature] || defaultMapping(csv));
  useFormDraft(profile);
  const [error, setError] = useState([]);
  const typeColumn = csv.headers.indexOf(profile.columns.type);
  const types = [...new Set(csv.rows.map(r => r[typeColumn]).filter(Boolean))];
  const update = (key, value) => setProfile(old => ({ ...old, [key]: value }));
  const apply = () => {
    try { const rows = mappedTransactions(csv, profile); setProfiles(old => ({ ...old, [csv.signature]: profile })); onMapped(rows); } catch (error) { setError(error.issues || [{ line: 1, field: 'mapping', reason: 'mapping' }]); }
  };
  return <div className="u-stack broker-mapper"><h3>{t('mapping_title')}</h3><p>{t('mapping_hint')}</p><div className="review-fields">{TX_FIELDS.map(key => <label key={key}>{t('mapping_' + key)}<select className="cx-input" value={profile.columns[key] || ''} onChange={e => update('columns', { ...profile.columns, [key]: e.target.value })}><option value="">{t('mapping_unassigned')}</option>{csv.headers.map(h => <option key={h} value={h}>{h}</option>)}</select></label>)}<label>{t('mapping_numbers')}<select className="cx-input" value={profile.numberFormat} onChange={e => update('numberFormat', e.target.value)}><option value="dot">1,234.56</option><option value="de">1.234,56</option></select></label><label>{t('mapping_dates')}<select className="cx-input" value={profile.dateFormat} onChange={e => update('dateFormat', e.target.value)}><option value="iso">YYYY-MM-DD</option><option value="de">DD.MM.YYYY</option></select></label><label>{t('mapping_dividend')}<select className="cx-input" value={profile.dividendAmount} onChange={e => update('dividendAmount', e.target.value)}><option value="gross">{t('mapping_gross')}</option><option value="net">{t('mapping_net')}</option></select></label></div>
    <h3>{t('mapping_types')}</h3><div className="review-fields">{types.map(type => <label key={type}>{type}<select className="cx-input" value={profile.types[type] || ''} onChange={e => update('types', { ...profile.types, [type]: e.target.value })}><option value="">{t('mapping_unassigned')}</option>{['buy', 'sell', 'deposit', 'withdrawal', 'dividend', 'fee'].map(k => <option key={k} value={k}>{t('tx_' + k)}</option>)}</select></label>)}</div>
    <div className="u-scroll-x"><table className="cx-table"><thead><tr>{csv.headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{csv.rows.slice(0, 3).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} data-private>{v}</td>)}</tr>)}</tbody></table></div>
    <ImportProblems issues={error} />{storageError && <p role="alert">{t('journal_storage_error')}</p>}<div className="workspace-toolbar"><Button variant="primary" onPress={apply}>{t('mapping_apply')}</Button><Button variant="secondary" onPress={onCancel}>{t('cancel')}</Button></div>
  </div>;
}
