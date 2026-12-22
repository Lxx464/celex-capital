import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Download, UploadCloud, PencilLine, BookOpen } from 'lucide-react';
import { useLang, LangCtx } from '../../context/LangCtx';
import { BROKER_GUIDES } from '../../data/brokerGuides';
import { POPULAR_BROKERS, findBrokers, supportFor } from '../../data/brokerSupport';
import { downloadCSV, templateCSVLines } from '../../lib/csv';

const SHORT_LIST = POPULAR_BROKERS.length;

function downloadTemplate(guide) {
  const [head, ...rest] = templateCSVLines(guide.csvTemplate);
  downloadCSV(`celex-vorlage-${guide.id}.csv`, ['\uFEFF' + head, ...rest]);
}

/**
 * Broker finder: pick a broker, see which file Celex can read from it, and
 * go straight on (choose file, template, manual entry). No wizard: the
 * three ways in stay visible next to it. No motion here by design.
 */
export default function BrokerFinder({ id, onClose, onChooseFile, onManual, onOpenGuide }) {
  const t = useLang();
  const lang = useContext(LangCtx);
  const detailRef = useRef(null);
  const searchRef = useRef(null);
  useEffect(() => { searchRef.current?.focus(); }, []);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [all, setAll] = useState(false);
  const nameOf = g => (g.nameKey ? t(g.nameKey) : g.name);

  const matches = useMemo(() => findBrokers(query, nameOf), [query, lang]);
  const popular = POPULAR_BROKERS.map(bid => BROKER_GUIDES.find(g => g.id === bid)).filter(Boolean);
  const searching = query.trim().length > 0;
  const shown = searching || all ? matches : popular;
  const chosen = shown.find(g => g.id === selected) || null;
  const fallbackTemplate = BROKER_GUIDES.find(g => g.id === (lang === 'de' ? 'generic-de' : 'generic-intl'));

  const pick = g => {
    setSelected(g.id);
    requestAnimationFrame(() => detailRef.current?.focus({ preventScroll: false }));
  };

  return (
    <div id={id} className="ifind" role="region" onKeyDown={event => {
      if (event.key === 'Escape' && !event.nativeEvent.isComposing && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    }} aria-labelledby={`${id}-t`}>
      <h3 className="ifind__title" id={`${id}-t`}>{t('ip_finder_title')}</h3>
      <label className="ifind__search">
        <span className="ifind__label">{t('ip_finder_label')}</span>
        <input
          ref={searchRef}
          type="search"
          className="cx-input"
          value={query}
          maxLength={60}
          autoComplete="off"
          placeholder={t('ip_finder_ph')}
          onChange={e => { setQuery(e.target.value); setSelected(null); }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && searching && shown.length === 1) {
              e.preventDefault();
              pick(shown[0]);
            }
          }}
        />
      </label>
      <p className="ifind__count" role="status">{t('ip_finder_count', { n: shown.length })}</p>
      {shown.length === 0 ? (
        <>
          <p className="ifind__none">{t('ip_finder_none')}</p>
          <div className="ifind__actions">
            {fallbackTemplate && <button type="button" className="cx-btn cx-btn--primary" onClick={() => downloadTemplate(fallbackTemplate)}>{t('guide_download_template')}</button>}
            <button type="button" className="cx-btn" onClick={onManual}>{t('ip_act_manual')}</button>
          </div>
        </>
      ) : (
        <ul className="ifind__chips">
          {shown.map(g => (
            <li key={g.id}>
              <button type="button" className="ifind__chip" aria-pressed={selected === g.id} onClick={() => pick(g)}>{nameOf(g)}</button>
            </li>
          ))}
        </ul>
      )}
      {!searching && matches.length > SHORT_LIST && (
        <button type="button" className="ifind__more" aria-expanded={all} onClick={() => { setAll(v => !v); setSelected(null); }}>
          {all ? t('ip_show_less') : t('ip_show_all', { n: matches.length })}
        </button>
      )}
      {chosen && <BrokerDetail key={chosen.id} guide={chosen} lang={lang} t={t} name={nameOf(chosen)} innerRef={detailRef} onChooseFile={onChooseFile} onManual={onManual} onOpenGuide={onOpenGuide} />}
    </div>
  );
}

function StateBadge({ state, t }) {
  return <span className={`ifind__state ifind__state--${state}`}>{t('ip_state_' + state)}</span>;
}

function BrokerDetail({ guide, lang, t, name, innerRef, onChooseFile, onManual, onOpenGuide }) {
  const sup = supportFor(guide);
  const generic = /^generic/.test(guide.id);
  const note = lang === 'en' ? guide.noteEN : lang === 'zh' ? guide.noteZH : guide.noteDE;
  const worksOut = sup.bookings === 'calc';
  const posText = sup.positions === 'no' ? t(worksOut ? 'ip_pos_no_calc' : 'ip_pos_no', { name })
    : generic ? t('ip_pos_generic')
    : sup.positions === 'reads' ? t('ip_pos_reads') : t('ip_pos_unverified');
  const download = () => downloadTemplate(guide);
  const needsTemplate = sup.positions === 'no' && !worksOut;
  return (
    <div className="ifind__detail" tabIndex={-1} ref={innerRef} role="group" aria-label={name}>
      <h4 className="ifind__name">{name}</h4>
      <p className="ifind__sub">{t('ip_detail_files')}</p>
      <ul className="ifind__files">
        <li>
          <div className="ifind__filehead"><span>{t('ip_kind_positions')}</span><StateBadge state={sup.positions} t={t} /></div>
          <p>{posText}</p>
          {note && sup.positions !== 'no' && guide.status !== 'bookings' && <p className="ifind__note">{note}</p>}
        </li>
        {sup.bookings && (
          <li>
            <div className="ifind__filehead"><span>{t('ip_kind_bookings')}</span><StateBadge state={sup.bookings} t={t} /></div>
            <p>{t('ip_bookings_' + sup.bookings)}</p>
            {note && guide.status === 'bookings' && <p className="ifind__note">{note}</p>}
          </li>
        )}
        {sup.receipt && (
          <li>
            <div className="ifind__filehead"><span>{t('ip_kind_receipt')}</span><StateBadge state="limited" t={t} /></div>
            <p>{t('ip_receipt_text')}</p>
          </li>
        )}
      </ul>
      {sup.template && <p className="ifind__tpl">{t(needsTemplate ? 'ip_tpl_when_now' : guide.status === 'bookings' ? 'ip_tpl_when_calc' : 'ip_tpl_when_else')}</p>}
      {guide.fmt && <p className="ifind__cols"><span className="ifind__sub">{t(sup.positions === 'no' ? 'ip_cols_template' : 'ip_cols')}</span> <span className="ifind__mono">{guide.fmt}</span></p>}
      <div className="ifind__actions">
        {needsTemplate && sup.template && <button type="button" className="cx-btn cx-btn--primary" onClick={download}><Download size={14} strokeWidth={2} />{t('guide_download_template')}</button>}
        {!needsTemplate && <button type="button" className="cx-btn cx-btn--primary" onClick={onChooseFile}><UploadCloud size={14} strokeWidth={2} />{t('ip_act_file')}</button>}
        {sup.receipt && <button type="button" className="cx-btn" onClick={onChooseFile}><UploadCloud size={14} strokeWidth={2} />{t('ip_act_receipt')}</button>}
        {!needsTemplate && sup.template && <button type="button" className="cx-btn" onClick={download}><Download size={14} strokeWidth={2} />{t('guide_download_template')}</button>}
        {needsTemplate && <button type="button" className="cx-btn" onClick={onChooseFile}><UploadCloud size={14} strokeWidth={2} />{t('ip_act_file')}</button>}
        <button type="button" className="cx-btn" onClick={onManual}><PencilLine size={14} strokeWidth={2} />{t('ip_act_manual')}</button>
        <button type="button" className="cx-btn cx-btn--ghost" onClick={() => onOpenGuide(guide.id)}><BookOpen size={14} strokeWidth={2} />{t('ip_act_guide', { name })}</button>
      </div>
    </div>
  );
}
