import { useState } from 'react';
import { useLang } from '../context/LangCtx';
import { signup, login, logout } from '../lib/account';

const STATUS_KEY = {
  syncing: 'account_sync_status_syncing',
  synced: 'account_sync_status_synced',
  pending: 'account_sync_status_pending',
  error: 'account_sync_status_error',
};

export default function AccountPanel({ session, onSessionChange, syncStatus }) {
  const t = useLang();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = mode === 'signup' ? await signup(email, password) : await login(email, password);
      onSessionChange({ userId: result.userId, email });
      setPassword('');
    } catch (err) {
      setError(err.message === 'An account with this email already exists' ? t('account_error_exists')
        : err.message === 'Incorrect email or password' ? t('account_error_creds')
        : t('account_error_unavailable'));
    } finally {
      setBusy(false);
    }
  };

  const doLogout = async () => {
    setBusy(true);
    try { await logout(); } catch { /* ignore — session is cleared client-side regardless */ }
    onSessionChange(null);
    setBusy(false);
  };

  if (session) {
    return (
      <div className="s-section s-section--noborder">
        <div className="s-row">
          <div className="s-label-wrap">
            <span className="s-label">{t('account_signed_in_as', { email: session.email || '' })}</span>
            {syncStatus && <span className="s-hint">{t(STATUS_KEY[syncStatus] || STATUS_KEY.synced)}</span>}
          </div>
          <button className="cx-btn cx-btn--secondary" onClick={doLogout} disabled={busy}>
            {t('account_logout_btn')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="s-section s-section--noborder">
      <div className="cx-seg">
        <button className={`cx-seg__btn${mode === 'signin' ? ' cx-seg__btn--active' : ''}`} onClick={() => setMode('signin')} type="button">
          {t('account_signin')}
        </button>
        <button className={`cx-seg__btn${mode === 'signup' ? ' cx-seg__btn--active' : ''}`} onClick={() => setMode('signup')} type="button">
          {t('account_signup')}
        </button>
      </div>
      <form onSubmit={submit} className="s-account-form">
        <input className="cx-input" type="email" placeholder={t('account_email')} value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="cx-input" type="password" placeholder={t('account_password')} value={password} onChange={e => setPassword(e.target.value)} minLength={8} required />
        {error && <span className="s-hint s-label--danger">{error}</span>}
        <button className="cx-btn cx-btn--primary" type="submit" disabled={busy}>
          {mode === 'signup' ? t('account_signup_btn') : t('account_signin_btn')}
        </button>
      </form>
    </div>
  );
}
