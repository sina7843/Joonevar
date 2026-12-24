import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';
import { StatusBadge, type StatusTone } from './status.tsx';

const fa = (n: number) => n.toLocaleString('fa-IR');

const KIND: Record<'CONTENT' | 'LISTING' | 'MESSAGE' | 'FINDER', { label: string; icon: IconName }> = {
  CONTENT: { label: 'گزارش محتوا', icon: 'fileText' },
  LISTING: { label: 'گزارش آگهی', icon: 'storefront' },
  MESSAGE: { label: 'گزارش پیام', icon: 'chatCircle' },
  FINDER: { label: 'گزارش جفت‌یابی', icon: 'pawPrint' },
};

/**
 * DS *ReportCard* (`.hz-report`): what was reported, why (the main reason +
 * «n دلیل دیگر»), how many reports and when the latest came, and either who
 * acts next or the outcome (CMPB-119, KOPS-030). Reporters are never named on
 * an ops screen (DEC-0235): only the count.
 */
export function ReportCard({
  kind,
  status,
  title,
  href,
  meta,
  reasons,
  excerpt,
  count,
  latestFa,
  foot,
  outcome,
  testId,
}: {
  kind: keyof typeof KIND;
  status: { tone: StatusTone; label: string };
  title: string;
  href?: string;
  meta?: ReactNode;
  /** Reasons, most frequent first. */
  reasons: readonly string[];
  excerpt?: string | null;
  count: number;
  latestFa?: string | null;
  foot?: ReactNode;
  outcome?: ReactNode;
  testId?: string;
}) {
  const k = KIND[kind];
  return (
    <article className="hz-card hz-report" data-testid={testId}>
      <div className="hz-report__head">
        <span className="hz-report__kind">
          <Icon name={k.icon} size="xs" />
          {k.label}
        </span>
        <StatusBadge tone={status.tone} size="sm">
          {status.label}
        </StatusBadge>
      </div>
      <div>
        <h2 className="hz-report__target">{href ? <Link href={href}>{title}</Link> : title}</h2>
        {meta ? <span className="hz-report__target-meta">{meta}</span> : null}
      </div>
      {reasons.length > 0 ? (
        <div className="hz-report__reason">
          <span className="hz-tag hz-tag--neutral">{reasons[0]}</span>
          {reasons.length > 1 ? <span>{'+ ' + fa(reasons.length - 1) + ' دلیل دیگر'}</span> : null}
        </div>
      ) : null}
      {excerpt ? <blockquote className="hz-report__excerpt">{excerpt}</blockquote> : null}
      <div className="hz-report__stats">
        <span className="hz-report__stat">
          <Icon name="flag" size="xs" />
          <span className={count >= 3 ? 'hz-report__count hz-report__count--high' : 'hz-report__count'}>{fa(count) + ' گزارش'}</span>
        </span>
        {latestFa ? <span className="hz-report__stat">{'آخرین: ' + latestFa}</span> : null}
      </div>
      {outcome ? <div className="hz-report__outcome">{outcome}</div> : foot ? <div className="hz-report__foot">{foot}</div> : null}
    </article>
  );
}
