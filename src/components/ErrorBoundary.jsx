import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { LangCtx } from '../context/LangCtx';
import { mkT } from '../data/translations';
import { reportException } from '../lib/sentry';

/**
 * Crash screen in the DS-v2 empty-state pattern: line icon, serif
 * headline, one sentence, one primary action. The raw error stays one
 * click away for bug reports instead of being the first thing shown.
 */
export default class ErrorBoundary extends Component {
  static contextType = LangCtx;
  constructor(props) {
    super(props);
    this.state = { err: null };
  }
  static getDerivedStateFromError(e) { return { err: e }; }
  componentDidCatch(error) { reportException(error); }
  render() {
    const { err } = this.state;
    if (!err) return this.props.children;
    const t = mkT(this.context || 'de');
    return (
      <div className="cx-empty cx-empty--textured cx-error" role="alert">
        <span className="cx-empty__icon" aria-hidden="true"><AlertTriangle size={24} strokeWidth={1.4} /></span>
        <h3 className="cx-empty__title">{t('error_title')}</h3>
        <p className="cx-empty__hint">{t('error_hint')}</p>
        <button type="button" className="cx-btn cx-btn--primary" onClick={() => window.location.reload()}>
          <RotateCcw size={12} strokeWidth={2} />
          {t('error_reload')}
        </button>
        <details className="cx-error__details">
          <summary>{t('error_details')}</summary>
          <pre>{String(err)}{err?.stack ? '\n\n' + err.stack : ''}</pre>
        </details>
      </div>
    );
  }
}
