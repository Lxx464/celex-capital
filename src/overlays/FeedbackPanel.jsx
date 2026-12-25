import { Drawer } from '../ui/Overlay';
import { useState, useContext, useRef } from 'react';
import { LangCtx } from '../context/LangCtx';
import { copyText } from '../lib/clipboard';
import { Check, Clipboard, Mail, AlertCircle } from 'lucide-react';
import { Switch } from '@heroui/react';
import SlideMark from '../ui/SlideMark';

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
    feedback_instructions: 'Der direkte Versand wurde nicht bestätigt. Du kannst dein Feedback kopieren oder manuell per E-Mail senden. Bei einem Verbindungsfehler könnte es bereits versendet worden sein.',
    feedback_unconfirmed: 'Versand nicht bestätigt',
    feedback_privacy: 'Beim Absenden werden Kategorie, Nachricht, optionale E-Mail-Adresse und ausdrücklich ausgewählte technische Angaben an unseren Server und ggf. an Resend (USA) zur Bearbeitung gesendet. Keine Depotdaten oder vertraulichen Angaben eingeben.',
    feedback_meta: 'System-Metadaten anhängen',
    feedback_meta_hint: 'Browserkennung, Auflösung, Sprache, Währung. Nur wenn aktiviert.',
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
    feedback_instructions: 'Direct delivery was not confirmed. You can copy your feedback or send it manually by email. After a connection failure, it may already have been sent.',
    feedback_unconfirmed: 'Delivery not confirmed',
    feedback_privacy: 'Submitting sends the category, message, optional email address and explicitly selected technical details to our server and, if configured, Resend (US) to handle your request. Do not enter portfolio data or confidential information.',
    feedback_meta: 'Attach system metadata',
    feedback_meta_hint: 'Browser identifier, screen size, language, currency. Only when switched on.',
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
    feedback_instructions: '未确认直接发送成功。您可以复制反馈或通过电子邮件手动发送。如连接中断，反馈可能已发送。',
    feedback_unconfirmed: '未确认发送',
    feedback_privacy: '提交时，类别、留言、选填邮箱及明确选择的技术信息会发送到我们的服务器，并可能通过 Resend（美国）处理。请勿输入投资组合或其他机密信息。',
    feedback_meta: '附带系统元数据',
    feedback_meta_hint: '浏览器标识、屏幕分辨率、语言、货币。仅在开启时附带。',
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
  const [attachMeta, setAttachMeta] = useState(false);
  
  const inFlight = useRef(false);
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
    if (!message.trim() || inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setIsDirect(false);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const systemInfo = attachMeta ? {
        userAgent: navigator.userAgent,
        screen: window.screen.width + 'x' + window.screen.height,
        language: lang,
        currency: settings?.displayCurrency || 'EUR',
        theme: settings?.theme || 'auto',
      } : undefined;
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, message, email, systemInfo }),
        signal: controller.signal,
      });
      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        const result = await response.json();
        if (result.success === true) setIsDirect(true);
      }
    } catch {
      // A timeout can occur after SMTP acceptance. Never auto-retry or open mailto.
    } finally {
      clearTimeout(timeout);
      inFlight.current = false;
      setSending(false);
      setSubmitted(true);
    }
  };

  const handleCopyOnly = async () => {
    if (!await copyText(getEmailBody())) return;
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
      <Drawer open={open} onClose={onClose} title={text.feedback_title}>
        <div>
          {submitted ? (
            <div className="feedback-success">
              <div className="feedback-success__icon">
                {isDirect ? <Check size={28} strokeWidth={3} /> : <AlertCircle size={28} />}
              </div>
              <h3 className="feedback-success__title">
                {isDirect ? text.feedback_success : text.feedback_unconfirmed}
              </h3>

              <p className="feedback-success__desc" role="status">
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
                      className={`cx-seg__btn cx-seg__btn--flex${category === v ? ' cx-seg__btn--on' : ''}`}
                      onClick={() => setCategory(v)}
                      disabled={sending}
                    >
                      {category === v && <SlideMark id="feedback-category" />}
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
                  maxLength={5000}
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
                  maxLength={254}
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
                  <Switch
                    isSelected={attachMeta}
                    onChange={setAttachMeta}
                    aria-label={text.feedback_meta}
                    isDisabled={sending}
                  >
                    <Switch.Content aria-label={text.feedback_meta}><Switch.Control><Switch.Thumb /></Switch.Control></Switch.Content>
                  </Switch>
                </div>
              </div>

              <p className="s-hint">{text.feedback_privacy}</p>

              {/* Submit */}
              <div className="feedback-submit-wrap">
                <button
                  type="submit"
                  className="cx-btn cx-btn--primary cx-btn--full"
                  disabled={!message.trim() || sending}
                >
                  {sending ? (
                    <>
                      <span className="cx-spinner" />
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
      </Drawer>
  );
}
