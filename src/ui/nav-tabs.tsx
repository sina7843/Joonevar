import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * DS *Tabs* as navigation (`.hz-tabs`): each tab is a link to its own address,
 * the current one carries `aria-current="page"`. Use it when switching changes
 * the URL (record kind, section); in-page panels use the client Tabs.
 */
export function NavTabs({
  label,
  tabs,
  dense = false,
  testId,
}: {
  label: string;
  tabs: ReadonlyArray<{ key: string; href: string; label: ReactNode; current: boolean; count?: number; testId?: string }>;
  dense?: boolean;
  testId?: string;
}) {
  return (
    <nav aria-label={label} data-testid={testId}>
      <div className={dense ? 'hz-tabs hz-tabs--sm' : 'hz-tabs'}>
        {tabs.map((tab) => (
          <Link key={tab.key} href={tab.href} className="hz-tabs__tab" aria-current={tab.current ? 'page' : undefined} data-testid={tab.testId}>
            {tab.label}
            {tab.count !== undefined && tab.count > 0 ? <span className="hz-count">{tab.count.toLocaleString('fa-IR')}</span> : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}
