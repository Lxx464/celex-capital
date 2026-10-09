import { RefreshCw } from 'lucide-react';
import { Button } from '@heroui/react';

/**
 * Empty state with a clear next action. A line-art icon, a serif headline,
 * one sentence and one primary pill — never a bare sentence on its own,
 * the reader should always know what to do next.
 */
export default function EmptyState({ icon: Icon, title, hint, actionLabel, onAction, actionIcon: ActionIcon = RefreshCw, compact = false, actionId, secondaryLabel, onSecondary }) {
  return (
    <div className={`cx-empty${compact ? ' cx-empty--compact' : ' cx-empty--textured'}`}>
      {Icon && (
        <span className="cx-empty__icon" aria-hidden="true">
          <Icon size={compact ? 18 : 24} strokeWidth={1.4} />
        </span>
      )}
      {title && <h3 className="cx-empty__title">{title}</h3>}
      {hint && <p className="cx-empty__hint">{hint}</p>}
      {(actionLabel && onAction) || (secondaryLabel && onSecondary) ? (
        <div className="cx-empty__actions">
          {actionLabel && onAction && (
            <Button id={actionId} variant="primary" onPress={onAction}>
              {ActionIcon && <ActionIcon size={12} strokeWidth={2} />}
              {actionLabel}
            </Button>
          )}
          {secondaryLabel && onSecondary && <Button variant="ghost" onPress={onSecondary}>{secondaryLabel}</Button>}
        </div>
      ) : null}
    </div>
  );
}
