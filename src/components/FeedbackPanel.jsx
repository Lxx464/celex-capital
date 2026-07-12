import { useState, useContext } from 'react';
import { LangCtx } from '../context/LangCtx';
import { X, MessageSquare, Check, Clipboard, Mail, Loader2 } from 'lucide-react';

const T = {
  de: {
    feedback_title: 'Feedback senden',
    feedback_category: 'Kategorie',
    feedback_bug: 'Fehler',
    feedback_feature: 'Vorschlag',
    feedback_other: 'Sonstiges',
    feedback_message: 'Deine Nachricht',
    feedback_email: 'Deine E-Mail (optional)',
    feedback_submit: 'Feedback absenden',
    feedback_sending: 'Feedback wird gesendet...',
    feedback_copied: 'In die Zwischenablage kopiert!',
    feedback_instructions: 'Bitte sende die E-Mail ab, die sich geöffnet hat, oder sende den kopierten Text manuell an support@celexstrategy.com. Der Text wurde auch in deine Zwischenablage kopiert.',
    feedback_meta: 'System-Metadaten anhängen',
    feedback_meta_hint: 'OS, Auflösung, Sprache, Währung. Keine persönlichen Daten.',
    feedback_success: 'Vielen Dank für dein Feedback!',
    feedback_direct_success: 'Dein Feedback wurde direkt übermittelt. Danke für deine Unterstützung!',
    feedback_copy_raw: 'Feedback kopieren',
    feedback_open_mail: 'E-Mail-Programm öffnen',
    feedback_placeholder: 'Beschreibe deinen Vorschlag oder das Problem möglichst genau...',
    feedback_email_placeholder: 'name@example.com',
    feedback_close: 'Schließen'
  },
  en: {
    feedback_title: 'Send Feedback',
    feedback_category: 'Category',
    feedback_bug: 'Bug',
    feedback_feature: 'Suggestion',
    feedback_other: 'Other',
    feedback_message: 'Your Message',
    feedback_email: 'Your Email (optional)',
    feedback_submit: 'Submit Feedback',
    feedback_sending: 'Sending feedback...',
    feedback_copied: 'Copied to clipboard!',
    feedback_instructions: 'Please send the email that opened, or manually send the text to support@celexstrategy.com. The text has also been copied to your clipboard.',
    feedback_meta: 'Attach system metadata',
    feedback_meta_hint: 'OS, screen size, language, currency. No personal data.',
    feedback_success: 'Thank you for your feedback!',
    feedback_direct_success: 'Your feedback was successfully submitted. Thank you for your support!',
    feedback_copy_raw: 'Copy Feedback Text',
    feedback_open_mail: 'Open Mail Client',
    feedback_placeholder: 'Describe your suggestion or issue in detail...',
    feedback_email_placeholder: 'name@example.com',
    feedback_close: 'Close'
  },
  zh: {
    feedback_title: '发送反馈',
    feedback_category: '类别',
    feedback_bug: '问题报告',
    feedback_feature: '功能建议',
    feedback_other: '其他',
    feedback_message: '您的反馈内容',
    feedback_email: '您的电子邮箱（选填）',
    feedback_submit: '提交反馈',
    feedback_sending: '正在发送反馈...',
    feedback_copied: '已复制到剪贴板！',
    feedback_instructions: '请发送刚刚打开的电子邮件，或手动将复制的文本发送至 support@celexstrategy.com。反馈内容已复制到剪贴板。',
    feedback_meta: '附带系统元数据',
    feedback_meta_hint: '操作系统、屏幕分辨率、语言、货币。不含个人敏感数据。',
    feedback_success: '感谢您的反馈！',
    feedback_direct_success: '您的反馈已成功直接提交。非常感谢您的支持！',
    feedback_copy_raw: '复制反馈内容',
    feedback_open_mail: '打开邮件客户端',
    feedback_placeholder: '请详细描述您的建议或遇到的问题...',
    feedback_email_placeholder: 'name@example.com',
    feedback_close: '关闭'
  }
};

export default function FeedbackPanel({ open, onClose, settings }) {
  const lang = useContext(LangCtx);
  const text = T[lang] || T.de;

  const [category, setCategory] = useState('feature');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [attachMeta, setAttachMeta] = useState(true);
  
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isDirect, setIsDirect] = useState(false); // true if sent directly, false if via mailto fallback
  const [copied, setCopied] = useState(false);

  const getEmailBody = () => {
    let metaString = '';
    if (attachMeta) {
      metaString = `\n\n---\nSystem Info:\n` +
                   `- User Agent: ${navigator.userAgent}\n` +
                   `- Screen: ${window.screen.width}x${window.screen.height}\n` +
                   `- Language: ${lang}\n` +
                   `- Currency: ${settings?.displayCurrency || 'EUR'}\n` +
                   `- Theme: ${settings?.theme || 'auto'}\n` +
                   `- Date: ${new Date().toISOString()}`;
    }

    return `Category: ${category}\n` +
           `Email: ${email || 'Not provided'}\n\n` +
           `Message:\n${message}` +
           `${metaString}`;
  };

  const getMailtoUrl = (body) => {
    const subject = `Celex Tracker Feedback - [${category.toUpperCase()}]`;
    return `mailto:support@celexstrategy.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    const bodyText = getEmailBody();
    
    // Copy to clipboard for user convenience
    try {
      await navigator.clipboard.writeText(bodyText);
      setCopied(true);
    } catch (clipErr) {
      console.error('[Feedback] Clipboard copy failed:', clipErr);
    }

    setIsDirect(false);
    setSubmitted(true);

    // Open local email client
    window.location.href = getMailtoUrl(bodyText);
  };

  const handleCopyOnly = () => {
    const body = getEmailBody();
    navigator.clipboard.writeText(body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setMessage('');
    setEmail('');
    setCategory('feature');
    setSubmitted(false);
    setCopied(false);
    setIsDirect(false);
  };

  return (
    <>
      <div className={`sheet-backdrop${open ? ' sheet-backdrop--open' : ''}`} onClick={onClose} />
      <div className={`settings-sheet settings-sheet--elevated${open ? ' settings-sheet--open' : ''}`}>
        <div className="settings-sheet__header">
          <span className="settings-sheet__title settings-sheet__title--icon">
            <MessageSquare size={20} className="feedback-icon--signal" />
            {text.feedback_title}
          </span>
          <button className="settings-sheet__close" onClick={onClose} aria-label="Close" disabled={sending}><X size={20} /></button>
        </div>

        <div className="settings-sheet__body">
          {submitted ? (
            <div className="feedback-success">
              <div className="feedback-success__icon">
                <Check size={28} strokeWidth={3} />
              </div>
              <h3 className="feedback-success__title">
                {text.feedback_success}
              </h3>

              <p className="feedback-success__desc">
                {isDirect ? text.feedback_direct_success : text.feedback_instructions}
              </p>

              <div className="feedback-success__actions">
                {!isDirect && (
                  <a
                    href={getMailtoUrl(getEmailBody())}
                    className="cx-btn cx-btn--primary"
                  >
                    <Mail size={16} />
                    {text.feedback_open_mail}
                  </a>
                )}

                <button
                  className={isDirect ? "cx-btn cx-btn--primary" : "cx-btn cx-btn--secondary"}
                  onClick={handleCopyOnly}
                >
                  <Clipboard size={16} />
                  {copied ? text.feedback_copied : text.feedback_copy_raw}
                </button>
              </div>

              <button
                className="cx-btn cx-btn--ghost feedback-success__reset"
                onClick={handleReset}
              >
                {lang === 'de' ? 'Weiteres Feedback senden' : lang === 'zh' ? '发送其他反馈' : 'Send other feedback'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="feedback-form">
              {/* Category */}
              <div className="s-section">
                <div className="s-label-wrap s-label-wrap--mb">
                  <span className="s-label">{text.feedback_category}</span>
                </div>
                <div className="cx-seg cx-seg--full">
                  {[['feature', text.feedback_feature], ['bug', text.feedback_bug], ['other', text.feedback_other]].map(([v, l]) => (
                    <button
                      type="button"
                      key={v}
                      className={`cx-seg__btn cx-seg__btn--flex${category === v ? ' cx-seg__btn--active' : ''}`}
                      onClick={() => setCategory(v)}
                      disabled={sending}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message */}
              <div className="s-section feedback-field">
                <div className="s-label-wrap">
                  <span className="s-label">{text.feedback_message}</span>
                </div>
                <textarea
                  className="cx-input cx-textarea"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder={text.feedback_placeholder}
                  disabled={sending}
                  required
                />
              </div>

              {/* Email */}
              <div className="s-section feedback-field">
                <div className="s-label-wrap">
                  <span className="s-label">{text.feedback_email}</span>
                </div>
                <input
                  type="email"
                  className="cx-input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={text.feedback_email_placeholder}
                  disabled={sending}
                />
              </div>

              {/* System Meta Toggle */}
              <div className="s-section">
                <div className="s-row">
                  <div className="s-label-wrap s-label-wrap--mr">
                    <span className="s-label">{text.feedback_meta}</span>
                    <span className="s-hint">{text.feedback_meta_hint}</span>
                  </div>
                  <button
                    type="button"
                    className={`cx-switch${attachMeta ? ' cx-switch--on' : ''}`}
                    onClick={() => setAttachMeta(!attachMeta)}
                    aria-label={text.feedback_meta}
                    aria-pressed={attachMeta}
                    disabled={sending}
                  >
                    <div className="cx-switch__thumb" />
                  </button>
                </div>
              </div>

              {/* Submit */}
              <div className="feedback-submit-wrap">
                <button
                  type="submit"
                  className="cx-btn cx-btn--primary cx-btn--full"
                  disabled={!message.trim() || sending}
                >
                  {sending ? (
                    <>
                      <Loader2 size={16} className="cx-spin" />
                      {text.feedback_sending}
                    </>
                  ) : (
                    <>
                      <Mail size={16} />
                      {text.feedback_submit}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
