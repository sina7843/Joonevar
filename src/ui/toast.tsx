'use client';

import { IconButton } from './icon-button.tsx';
import { useEffect, useState } from 'react';
import { Icon } from './icon.tsx';

type Tone = 'success' | 'error' | 'info';
interface ToastItem {
  readonly id: number;
  readonly tone: Tone;
  readonly text: string;
}

const EVENT = 'hz-toast';
let next = 1;

/**
 * Show a short confirmation (DS *Toast*, CMPB-076). Only for the result of
 * something the person just did that barely changes the page («شناسه کپی شد»);
 * form errors and decisions stay inline. Safe to call where no region is
 * mounted: nothing happens.
 */
export function toast(text: string, tone: Tone = 'success') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ToastItem>(EVENT, { detail: { id: next++, tone, text } }));
}

/**
 * A form action that also says its success in a toast. For a form inside a list
 * row: a saved row can move to a later page, or offer no further move, and take
 * the form and its own message with it.
 */
export function announced<S extends { readonly ok?: boolean; readonly message?: string }>(
  action: (previous: S, form: FormData) => Promise<S>,
): (previous: S, form: FormData) => Promise<S> {
  return async (previous, form) => {
    const result = await action(previous, form);
    if (result.ok && result.message) toast(result.message);
    return result;
  };
}

/**
 * The page's one toast region: at most three, newest nearest the edge, each
 * dismissed after 5 s (errors stay until closed). `aboveBar` lifts it over the
 * PublicShell tab bar below 1024.
 */
export function ToastRegion({ aboveBar = false }: { aboveBar?: boolean }) {
  const [items, setItems] = useState<readonly ToastItem[]>([]);
  useEffect(() => {
    const onToast = (event: Event) => {
      const item = (event as CustomEvent<ToastItem>).detail;
      setItems((current) => [...current, item].slice(-3));
      if (item.tone !== 'error') setTimeout(() => setItems((current) => current.filter((t) => t.id !== item.id)), 5000);
    };
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);
  return (
    <div className={aboveBar ? 'hz-toast-region hz-toast-region--above-bar' : 'hz-toast-region'} role="region" aria-label="پیام‌های کوتاه">
      {items.map((item) => (
        <div key={item.id} className={'hz-toast hz-toast--' + item.tone} role={item.tone === 'error' ? 'alert' : 'status'} data-testid="toast">
          <Icon name={item.tone === 'error' ? 'warningCircle' : item.tone === 'info' ? 'info' : 'checkCircle'} size="sm" />
          <p className="hz-toast__text">{item.text}</p>
          <div className="hz-toast__actions">
            <IconButton icon="x" size="sm" label="بستن" onClick={() => setItems((current) => current.filter((t) => t.id !== item.id))} />
          </div>
        </div>
      ))}
    </div>
  );
}
