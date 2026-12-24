import { Alert } from './alert.tsx';
import type { ReactNode } from 'react';
import { ButtonLink } from './button.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';
import { ActionOwner, type ActionOwnerKind } from './status.tsx';

/**
 * The shared surface states of §8 and §26 — DS *PageStates* (`.hz-state`,
 * `.hz-skeleton`). Every list and case screen uses these instead of inventing
 * its own, so a locked card never simply disappears and a waiting state always
 * names the owner of the next action.
 */

/** Skeleton in the shape of what it stands for: a card list, or the rows of a DataTable / CaseQueue (CMPB-081). */
export function LoadingState({ rows = 3, label = 'در حال بارگذاری', variant = 'cards' }: { rows?: number; label?: string; variant?: 'cards' | 'table' }) {
  if (variant === 'table') {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="hz-table-wrap">
        <table className="hz-table hz-table--stack" aria-hidden="true">
          <tbody>
            {Array.from({ length: rows }).map((_, index) => (
              <tr key={index}>
                <td className="hz-table__lead w-1/2">
                  <span className="hz-skeleton hz-skeleton--title" />
                </td>
                <td>
                  <span className="hz-skeleton hz-skeleton--pill" />
                </td>
                <td className="w-1/4">
                  <span className="hz-skeleton hz-skeleton--text" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div role="status" aria-busy="true" aria-label={label} className="space-y-md">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="hz-card flex items-center gap-md">
          <span className="hz-skeleton hz-skeleton--thumb" />
          <span className="min-w-0 flex-1">
            <span className="hz-skeleton hz-skeleton--title" />
            <span className="hz-skeleton hz-skeleton--text" />
          </span>
          <span className="hz-skeleton hz-skeleton--pill" />
        </div>
      ))}
    </div>
  );
}

export function StateBox({
  tone,
  icon,
  title,
  children,
  owner,
  action,
  compact = false,
  role,
  testId,
}: {
  tone?: 'error' | 'warning' | 'waiting';
  icon: IconName;
  title: string;
  children?: ReactNode;
  owner?: ActionOwnerKind;
  action?: ReactNode;
  compact?: boolean;
  role?: 'alert' | 'status';
  testId?: string;
}) {
  return (
    <div
      role={role}
      className={['hz-state', tone ? 'hz-state--' + tone : '', compact ? 'hz-state--compact' : ''].join(' ').trim()}
    >
      <div className="hz-state__icon">
        <Icon name={icon} size="lg" />
      </div>
      <p className="hz-state__title" data-testid={testId}>
        {title}
      </p>
      {children ? <div className="hz-state__body">{children}</div> : null}
      {owner ? <ActionOwner owner={owner} /> : null}
      {action ? <div className="hz-state__actions">{action}</div> : null}
    </div>
  );
}

/** Empty: the reason and the next step (DS rule 4). */
export function EmptyState({
  title,
  description,
  action,
  icon = 'tray',
  testId,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: IconName;
  testId?: string;
}) {
  return (
    <div className="hz-card">
      <StateBox icon={icon} title={title} action={action} testId={testId} compact>
        {description}
      </StateBox>
    </div>
  );
}

/** A technical failure the user can retry. Distinct from a rejected request (§24.3). */
export function NetworkErrorState({ retryHref, compact = false }: { retryHref: string; compact?: boolean }) {
  return (
    <StateBox
      compact={compact}
      role="alert"
      tone="error"
      icon="wifiSlash"
      title="ارتباط برقرار نشد"
      action={
        <ButtonLink tone="secondary" href={retryHref} iconStart="arrowClockwise">
          تلاش دوباره
        </ButtonLink>
      }
    >
      اطلاعات این بخش دریافت نشد. داده واردشده شما حفظ شده است.
    </StateBox>
  );
}

/**
 * A page or section failed to render (DS *PageStates* error). Nothing about the
 * failure is shown; the caller supplies the retry (a `reset()` button in an
 * error boundary). CMPB-080.
 */
export function PageErrorState({ action, title = 'این صفحه باز نشد' }: { action?: ReactNode; title?: string }) {
  return (
    <StateBox role="alert" tone="error" icon="warningCircle" title={title} action={action}>
      مشکلی در نمایش این صفحه پیش آمد. چند لحظه بعد دوباره تلاش کنید.
    </StateBox>
  );
}

/**
 * Needs correction (K11): the reviewer's full reason, who asked and when, and
 * one primary action that jumps to the form on the same page. The previous
 * valid data and files are kept (§26). The reviewer is named by office, never
 * by person. Without `correctionHref` (the other party of a case) it only informs.
 */
export function NeedsCorrectionState({
  reason,
  correctionHref,
  reviewer,
  reviewedAt,
  note = 'اطلاعات و فایل‌های قبلی شما حفظ شده است؛ همین پرونده را اصلاح و دوباره ارسال کنید.',
  reasonTestId,
}: {
  reason: string;
  correctionHref?: string;
  reviewer: string;
  reviewedAt?: Date | null;
  note?: string;
  reasonTestId?: string;
}) {
  const when = reviewedAt
    ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Tehran' }).format(reviewedAt)
    : null;
  return (
    <div className="space-y-md" data-testid="needs-correction">
      <Alert tone="warning" title="دلیل اصلاح">
        <span className="block" data-testid={reasonTestId}>
          {reason}
        </span>
        <span className="block text-caption text-text-secondary">
          {reviewer}
          {reviewedAt && when ? (
            <>
              ، <time dateTime={reviewedAt.toISOString()}>{when}</time>
            </>
          ) : null}
        </span>
      </Alert>
      {correctionHref ? (
        <>
          <p className="text-body-sm">{note}</p>
          <ButtonLink href={correctionHref} size="lg" block data-testid="correct-and-resend">
            اصلاح و ارسال دوباره
          </ButtonLink>
        </>
      ) : null}
    </div>
  );
}

/** Waiting on someone else. Never claims the review has succeeded (§26). */
export function WaitingState({ title, owner, detail }: { title: string; owner: ActionOwnerKind; detail?: string }) {
  return (
    <div className="hz-card">
      <StateBox tone="waiting" icon="hourglassMedium" title={title} owner={owner} compact>
        {detail}
      </StateBox>
    </div>
  );
}

/**
 * DS *SyntheticNotice* bar: a thin neutral strip above every shell in a
 * non-production build, so no screen of the test environment is mistaken for
 * real records. The root layout renders it only when `APP_ENV` is not
 * production; in production it is never sent (CMPB-087).
 */
export function SyntheticEnvironmentBar() {
  return (
    <div className="hz-synthetic" role="note" aria-label="محیط آزمایشی" data-testid="synthetic-environment">
      <Icon name="flask" size="md" />
      <span>
        <b>محیط آزمایشی</b> — همه داده‌ها ساختگی است. شماره‌های موبایل با <bdi className="hz-id" dir="ltr">0999</bdi> و کدهای ملی
        از <bdi className="hz-id" dir="ltr">9000000000</bdi> شروع می‌شوند.
      </span>
    </div>
  );
}

/**
 * Marks a region whose contents are synthetic — DS *SyntheticNotice*. Placeholder
 * data must always be visibly labelled so a demo screen is never mistaken for
 * real records.
 */
export function SyntheticNotice({ children }: { children: ReactNode }) {
  return (
    <div data-synthetic="true" className="space-y-md">
      <div className="hz-synthetic" role="note" aria-label="داده نمایشی">
        <Icon name="flask" size="md" />
        <span>
          <b>داده نمایشی و ساختگی</b>، فقط برای بررسی الگوهای رابط کاربری، نه رکورد واقعی.
        </span>
      </div>
      <div>{children}</div>
    </div>
  );
}
