'use client';

import { useEffect, type RefObject } from 'react';

/**
 * DS *PopoverMenu* keyboard model (CMPB-033, CMPB-034): on open, focus goes to
 * the first item; ↑/↓ move and wrap, Home/End jump; Escape closes and returns
 * focus to the trigger; Tab closes and lets focus move on; an outside click
 * closes. Items are the `[role="menuitem"]` / `[role="menuitemradio"]` inside.
 */
export function useMenuKeys(
  open: boolean,
  close: () => void,
  menu: RefObject<HTMLElement | null>,
  trigger: RefObject<HTMLElement | null>,
  root: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]') ?? []);
    items()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      const list = items();
      const at = list.indexOf(document.activeElement as HTMLElement);
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        trigger.current?.focus();
      } else if (event.key === 'Tab') {
        close();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        list[(at + step + list.length) % list.length]?.focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        list[event.key === 'Home' ? 0 : list.length - 1]?.focus();
      }
    };
    const onClick = (event: MouseEvent) => !root.current?.contains(event.target as Node) && close();
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open, close, menu, trigger, root]);
}
