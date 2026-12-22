import { guideLink } from '../lib/langPath';

/**
 * A broker that opens its short guide in the app. Brokers with a full guide
 * page (hilfe/, en/help/) are a real link to it, so search engines find the
 * page and a new tab opens it; a plain click stays in the app.
 */
export default function GuideLink({ id, lang, onOpenGuide, className, children }) {
  const link = guideLink(id, lang);
  const open = () => onOpenGuide?.(id);
  if (!link) return <button type="button" className={className} onClick={open}>{children}</button>;
  return (
    <a
      {...link}
      className={className}
      onClick={e => {
        if (!onOpenGuide || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open();
      }}
    >
      {children}
    </a>
  );
}
