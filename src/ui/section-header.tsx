import Link from 'next/link';
import { PageCrumbs } from './page-crumbs.tsx';
import type { ReactNode } from 'react';
import { Icon } from './icon.tsx';
import { ActionRow } from './button.tsx';

/**
 * SectionHeader — the system's signature (DS *SectionHeader*): a 4px accent bar
 * at the start, a Bold title, an optional count, and «مشاهده همه ←» at the end.
 * `sm` is the OpsShell / in-card size (16/26, bar 3×16).
 */
export function SectionHeader({
  title,
  count,
  countNoun,
  link,
  end,
  size = 'md',
  as: Tag = 'h2',
  id,
}: {
  title: ReactNode;
  count?: string;
  /** What is counted: «۱۴ مطلب», never a bare «۱۴» (DS *SectionHeader*). */
  countNoun?: string;
  link?: { href: string; label?: ReactNode; hiddenSuffix?: string };
  /** A badge at the inline end, in place of the link (K2 «عضویت انجمن»). */
  end?: ReactNode;
  size?: 'md' | 'sm';
  as?: 'h2' | 'h3';
  id?: string;
}) {
  return (
    <div className={size === 'sm' ? 'hz-section-header hz-section-header--sm' : 'hz-section-header'}>
      <Tag className="hz-section-header__title" id={id}>
        <span className="hz-section-header__bar" aria-hidden="true" />
        <span>
          {title}
          {/* A bare «۰» says nothing; an empty section shows its empty state instead (CMPB-096). */}
          {count && count !== '۰' && count !== '0' ? <span className="hz-section-header__count"> {countNoun ? count + ' ' + countNoun : count}</span> : null}
        </span>
      </Tag>
      {end}
      {link ? (
        <Link className="hz-link hz-link--standalone hz-section-header__link" href={link.href}>
          {link.label ?? 'مشاهده همه'}
          {/* «مشاهده همه» alone is ambiguous out of context: the section's name follows for screen readers (CMPB-097). */}
          {link.hiddenSuffix ? (
            <span className="hz-visually-hidden"> {link.hiddenSuffix}</span>
          ) : typeof title === 'string' ? (
            <span className="hz-visually-hidden">{' ' + title}</span>
          ) : null}
          <Icon name="arrowRight" size="xs" mirror />
        </Link>
      ) : null}
    </div>
  );
}

/**
 * PageHeader — DS *PageHeader*: optional crumbs (≥768) and back link (<768),
 * the h1, a meta line, and the page actions (start = primary).
 * `primaryAction` sits with the actions from 768 and below it moves to a
 * sticky ActionRow at the bottom of the phone screen (CMPB-090).
 */
export function PageHeader({
  title,
  meta,
  actions,
  primaryAction,
  back,
  aside,
  level = 'h1',
  size = 'h1',
  crumbs,
  avatar,
}: {
  title: ReactNode;
  /** K2: the person's large avatar before the greeting. */
  avatar?: ReactNode;
  /**
   * The trail inside the header (CMPB-091): shown from 768; below it the
   * mobile «بازگشت» is built from the last linked crumb unless `back` is given.
   */
  crumbs?: ReadonlyArray<{ name: string; href?: string }>;
  meta?: readonly ReactNode[];
  actions?: ReactNode;
  /** The page's one main action: in the header ≥768, a sticky bottom row <768. */
  primaryAction?: ReactNode;
  back?: { href: string; label?: string };
  /** Next to the title (identifier, badge). */
  aside?: ReactNode;
  /** `p` when the card below holds the page's h1 (payment return pages, CMPB-050). */
  level?: 'h1' | 'h2' | 'p';
  size?: 'h1' | 'h2' | 'h3';
}) {
  const Tag = level;
  const parent = crumbs ? [...crumbs].reverse().find((crumb) => crumb.href) : undefined;
  if (!back && parent?.href) back = { href: parent.href, label: parent.name };
  const text = (
        <div className="hz-page-header__text">
      {crumbs ? (
        <span className="hz-show-md">
          <PageCrumbs items={crumbs} />
        </span>
      ) : null}
      {back ? (
        <Link className="hz-page-header__back hz-page-header__back--mobile" href={back.href}>
          <Icon name="arrowLeft" size="sm" mirror />
          {back.label ?? 'بازگشت'}
        </Link>
      ) : null}
      <div className="hz-page-header__title-row">
        <Tag className={'hz-' + size}>{title}</Tag>
        {aside}
      </div>
      {meta && meta.length > 0 ? (
        <div className="hz-page-header__meta">
          {meta.map((item, index) => (
            <span key={index} className="hz-page-header__meta-item">
              {item}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
  return (
    <header className="hz-page-header">
      {avatar ? (
        <div className="flex min-w-0 items-center gap-md">
          {avatar}
          {text}
        </div>
      ) : (
        text
      )}
      {actions || primaryAction ? (
        <div className="hz-page-header__actions">
          {primaryAction ? <span className="hz-show-md">{primaryAction}</span> : null}
          {actions}
        </div>
      ) : null}
      {primaryAction ? (
        <div className="hz-hide-md">
          <ActionRow sticky primary={primaryAction} />
        </div>
      ) : null}
    </header>
  );
}

/** Loading placeholder for a PageHeader: the title bar and one meta line. */
export function PageHeaderSkeleton({ label = 'در حال بارگذاری' }: { label?: string }) {
  return (
    <div className="hz-page-header" role="status" aria-busy="true" aria-label={label}>
      <div className="hz-page-header__text w-full">
        <span className="hz-skeleton hz-skeleton--title" />
        <span className="hz-skeleton hz-skeleton--text w-1/3" />
      </div>
    </div>
  );
}
