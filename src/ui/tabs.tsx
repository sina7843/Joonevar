'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

/**
 * DS *Tabs* (`.hz-tabs`), in-page panels: arrows, Home and End move and select,
 * only the current tab is in the tab order. Hidden panels stay mounted, so a
 * half-filled form survives a look at another section. A link to something
 * inside a hidden panel (`#edit`) opens that panel. When switching should
 * change the address, use NavTabs instead.
 */
export function Tabs({ label, tabs }: { label: string; tabs: ReadonlyArray<{ key: string; label: string; count?: number; panel: ReactNode }> }) {
  const [current, setCurrent] = useState(tabs[0]?.key);
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reveal = (hash: string) => {
      const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      const panel = target && root.current?.contains(target) ? target.closest<HTMLElement>('[role="tabpanel"]') : null;
      if (!panel?.dataset.tab) return;
      setCurrent(panel.dataset.tab);
      requestAnimationFrame(() => target!.scrollIntoView());
    };
    // Clicks as well as hashchange: pressing the same link twice changes no address.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.('a[href^="#"]');
      if (link) reveal(link.getAttribute('href')!);
    };
    const onHash = () => reveal(window.location.hash);
    onHash();
    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', onHash);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);
  const onKeyDown = (event: KeyboardEvent) => {
    const at = tabs.findIndex((tab) => tab.key === current);
    // RTL: the next tab is to the left.
    const to =
      event.key === 'ArrowLeft'
        ? (at + 1) % tabs.length
        : event.key === 'ArrowRight'
          ? (at - 1 + tabs.length) % tabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? tabs.length - 1
              : -1;
    if (to < 0) return;
    event.preventDefault();
    setCurrent(tabs[to]!.key);
    list.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus();
  };
  return (
    <div ref={root} className="space-y-lg">
      <div ref={list} className="hz-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            className="hz-tabs__tab"
            id={id + '-t-' + tab.key}
            aria-selected={tab.key === current}
            aria-controls={id + '-p-' + tab.key}
            tabIndex={tab.key === current ? 0 : -1}
            onClick={() => setCurrent(tab.key)}
            data-testid={'tab-' + tab.key}
          >
            {tab.label}
            {tab.count ? <span className="hz-count">{tab.count.toLocaleString('fa-IR')}</span> : null}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.key} role="tabpanel" data-tab={tab.key} className="hz-tabs__panel space-y-lg" id={id + '-p-' + tab.key} aria-labelledby={id + '-t-' + tab.key} hidden={tab.key !== current}>
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
