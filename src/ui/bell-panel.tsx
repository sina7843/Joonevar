'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './icon.tsx';

export interface BellItem {
  readonly id: string;
  readonly titleFa: string;
  readonly bodyFa: string;
  readonly unread: boolean;
  readonly atIso: string;
  readonly whenFa: string;
}

const countFa = (n: number) => (n > 99 ? '۹۹+' : n.toLocaleString('fa-IR'));

/**
 * DS *NotificationBell*: below 768 the bell is a link to /notifications; from
 * 768 it opens a 380px panel of the latest notifications with «همه اعلان‌ها»
 * (CMPB-115, SHL-017). Escape and an outside click close it. Opening an item
 * goes through /notifications/[id], which re-authorizes on the server.
 * «همه را خوانده‌شده کن» is not offered: no server action marks all read.
 */
export function BellPanel({ unread, items }: { unread: number; items: readonly BellItem[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const label = 'اعلان‌ها' + (unread > 0 ? '، ' + unread.toLocaleString('fa-IR') + ' خوانده‌نشده' : '');
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const onClick = (event: MouseEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);
  const badge = unread > 0 ? <span className="hz-icon-btn__count" aria-hidden="true">{countFa(unread)}</span> : null;
  return (
    <span ref={root} className="hz-bell" data-testid="bell">
      <Link href="/notifications" className="hz-icon-btn hz-hide-md" aria-label={label}>
        <Icon name="bell" size="md" />
        {badge}
      </Link>
      <button
        ref={trigger}
        type="button"
        className="hz-icon-btn hz-show-md"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        data-testid="bell-toggle"
      >
        <Icon name="bell" size="md" />
        {badge}
      </button>
      <div className="hz-notification-panel hz-bell__panel" id={id} role="region" aria-labelledby={id + '-t'} hidden={!open} data-testid="bell-panel">
        <div className="hz-notification-panel__head">
          <h2 className="hz-notification-panel__title" id={id + '-t'}>
            اعلان‌ها
            {unread > 0 ? <span className="hz-count">{countFa(unread)}</span> : null}
          </h2>
        </div>
        {items.length === 0 ? (
          <div className="hz-state hz-state--compact">
            <p className="hz-state__title">اعلانی ندارید</p>
          </div>
        ) : (
          <ul className="hz-notifications hz-notifications--compact hz-notification-panel__list">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={'/notifications/' + item.id} className={item.unread ? 'hz-notification hz-notification--unread' : 'hz-notification'}>
                  <span className="hz-notification__dot" aria-hidden="true" />
                  <span className="hz-notification__body">
                    <span className="hz-notification__title">
                      <span className="hz-visually-hidden">{item.unread ? 'خوانده‌نشده: ' : 'خوانده‌شده: '}</span>
                      {item.titleFa}
                    </span>
                    <span className="hz-notification__text">{item.bodyFa}</span>
                    <time className="hz-notification__time" dateTime={item.atIso}>
                      {item.whenFa}
                    </time>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="hz-notification-panel__foot">
          <Link className="hz-link hz-link--standalone" href="/notifications">
            همه اعلان‌ها
            <Icon name="arrowLeft" size="xs" mirror />
          </Link>
        </div>
      </div>
    </span>
  );
}
