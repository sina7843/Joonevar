import type { ReactNode } from 'react';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';

const ICON: Record<'info' | 'success' | 'warning' | 'error', IconName> = {
  info: 'info',
  success: 'checkCircle',
  warning: 'warning',
  error: 'warningCircle',
};

/**
 * DS *InlineMessage* (`.hz-inline-msg`): one quiet line with its tone icon,
 * under or beside the thing it is about. Not an Alert (no title, no actions).
 */
export function InlineMessage({
  tone = 'info',
  children,
  testId,
  as: Tag = 'p',
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  children: ReactNode;
  testId?: string;
  as?: 'p' | 'div' | 'li';
}) {
  return (
    <Tag className={'hz-inline-msg hz-inline-msg--' + tone} data-testid={testId}>
      <Icon name={ICON[tone]} size="xs" />
      <span className="hz-inline-msg__text">{children}</span>
    </Tag>
  );
}
