import type { ReactNode } from 'react';
import { Icon } from './icon.tsx';

/**
 * DS *TextLink*, external: opens in a new tab, says so to screen readers and
 * shows the out arrow at the end (CMPB-105). `ours` marks a page or file of this
 * site, which is not `nofollow`.
 */
export function ExternalLink({
  href,
  ours = false,
  standalone = false,
  children,
}: {
  href: string;
  ours?: boolean;
  standalone?: boolean;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel={(ours ? '' : 'nofollow ') + 'noopener noreferrer'}
      className={standalone ? 'hz-link hz-link--standalone' : 'hz-link'}
    >
      {children}
      <span className="hz-visually-hidden"> (در زبانه تازه باز می‌شود)</span>
      {standalone ? null : ' '}
      <Icon name="arrowSquareOut" size="xs" mirror />
    </a>
  );
}
