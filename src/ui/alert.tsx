import type { ReactNode } from 'react';
import type { StatusTone } from './status.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';

/**
 * Alert — DS *Alert* (`.hz-alert`): reason for a lock, a limitation, a
 * correction request or a warning, in the tone of its status family.
 *
 * `role="alert"` only for what the user must notice now (errors and
 * corrections); advisory notices use `role="status"`, so a cooldown warning is
 * not announced with the urgency of a rejection (§24.3).
 */
const GLYPH: Record<StatusTone, IconName> = {
  neutral: 'fileText',
  info: 'info',
  success: 'checkCircle',
  warning: 'warning',
  error: 'warningCircle',
};

export function Alert({
  tone = 'info',
  title,
  children,
  action,
  secondaryAction,
  inlineAction = false,
}: {
  tone?: StatusTone;
  /** Optional: a one-line notice can be its body alone (CMPA1-017). */
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  /** A second, quieter action after the first. */
  secondaryAction?: ReactNode;
  /** From 768 the actions sit on the same line as the text (DS `--inline-action`). */
  inlineAction?: boolean;
}) {
  const urgent = tone === 'error' || tone === 'warning';
  // Below the text by default; beside it with `inlineAction` (the bundle sets the row from 768).
  const actions =
    action || secondaryAction ? (
      <div className="hz-alert__actions">
        {action}
        {secondaryAction}
      </div>
    ) : null;
  return (
    <div role={urgent ? 'alert' : 'status'} className={'hz-alert hz-alert--' + tone + (inlineAction ? ' hz-alert--inline-action' : '')}>
      {/* The glyph repeats the tone the colour already carries, so it stays out
          of the accessibility tree; the title is what is announced. */}
      <Icon name={GLYPH[tone]} size="sm" className="hz-alert__icon" />
      <div className="hz-alert__body">
        {title ? <span className="hz-alert__title">{title}</span> : null}
        {children ? <div>{children}</div> : null}
        {!inlineAction ? actions : null}
      </div>
      {inlineAction ? actions : null}
    </div>
  );
}
