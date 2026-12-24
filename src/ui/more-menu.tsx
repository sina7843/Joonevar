'use client';

import Link from 'next/link';
import { useCallback, useId, useRef, useState } from 'react';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';
import { useMenuKeys } from './menu-keys.ts';

/**
 * DS *PopoverMenu*, «بیشتر» (CMPB-033): a record's secondary destinations behind
 * one three-dot button, so the header keeps its main action. Links only; an
 * action that changes the record keeps its own form and confirmation.
 */
export function MoreMenu({
  label,
  items,
  testId,
}: {
  /** Names the record: «کنش‌های بیشتر آگهی لونا». */
  label: string;
  items: ReadonlyArray<{ href: string; label: string; icon: IconName }>;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  useMenuKeys(open, close, menu, trigger, root);
  if (items.length === 0) return null;
  return (
    <div ref={root} className="hz-popover" data-testid={testId}>
      <button
        ref={trigger}
        type="button"
        className="hz-icon-btn hz-icon-btn--outline"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="dotsThree" size="md" />
      </button>
      <div ref={menu} className="hz-menu hz-menu--popover" role="menu" id={id} aria-label={label} hidden={!open}>
        {items.map((item) => (
          <Link key={item.href} href={item.href} className="hz-menu__action" role="menuitem" onClick={close}>
            <Icon name={item.icon} size="sm" />
            <span className="hz-menu__action-label">{item.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
