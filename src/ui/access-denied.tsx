import Link from 'next/link';
import { ButtonLink } from './button.tsx';
import { Logo } from './logo.tsx';
import { Icon } from './icon.tsx';
import type { AppError } from '../domain/errors.ts';
import { FocusHeading } from './focus-on-mount.tsx';

/**
 * Denial screen — DS *AccessDenied* (`.hz-state`).
 *
 * It states which of the two things is missing — being signed in, or holding
 * the context — without leaking whether the target record exists.
 */
export function AccessDenied({ error }: { error: AppError }) {
  const unauthenticated = error.code === 'UNAUTHENTICATED';
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-dvh max-w-(--size-content-lg) flex-col items-center justify-center gap-lg p-xl">
      <Link href="/" aria-label="همزیست — صفحه اصلی">
        <Logo size="mobile" />
      </Link>
      <div className="hz-card w-full">
        <div className="hz-state">
          <span className="hz-state__icon">
            <Icon name={unauthenticated ? 'signIn' : 'lockSimple'} size="lg" mirror={unauthenticated} />
          </span>
          {/* DS AccessDenied: the h1 takes focus so the reason is heard first (CMPA1-009); copy per the reason table (CMPA1-008). */}
          <FocusHeading as="h1" className="hz-state__title">
            {unauthenticated ? 'برای دیدن این صفحه وارد شوید' : 'این بخش با نقش فعلی شما باز نیست'}
          </FocusHeading>
          <p className="hz-state__body">
            {unauthenticated
              ? 'برای دیدن این صفحه باید وارد حساب خود شوید.'
              : 'این صفحه در نقش فعلی شما در دسترس نیست. محیط‌های عملیاتی انجمن، مرکز ژنتیک و سوپرادمین جدا هستند و با تغییر نقش عمومی باز نمی‌شوند.'}
          </p>
          {/* What is missing, in words; the machine code stays out of sight for tests (CMPA1-007). */}
          <p className="hz-state__missing" data-testid="denial-code" data-code={error.code}>
            آنچه کم است: <b>{unauthenticated ? 'ورود به حساب' : 'نقش یا محیط عملیاتی لازم برای این صفحه'}</b>
          </p>
          <div className="hz-state__actions">
            {unauthenticated ? (
              <ButtonLink tone="primary" href="/login">
                ورود با شماره موبایل
              </ButtonLink>
            ) : (
              <ButtonLink tone="secondary" href="/dashboard">
                بازگشت به داشبورد
              </ButtonLink>
            )}
            <ButtonLink tone="ghost" href="/">
              صفحه اصلی
            </ButtonLink>
          </div>
        </div>
      </div>
    </main>
  );
}

/**
 * A record that this actor may not see. The answer is the same whether the
 * record belongs to somebody else or does not exist, so one owner cannot probe
 * for another owner's identifiers.
 */
export function RecordNotFound({ error }: { error: AppError }) {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-dvh max-w-(--size-content-lg) flex-col items-center justify-center gap-lg p-xl">
      <Link href="/" aria-label="همزیست — صفحه اصلی">
        <Logo size="mobile" />
      </Link>
      <div className="hz-card w-full">
        <div className="hz-state">
          <span className="hz-state__icon">
            <Icon name="magnifyingGlass" size="lg" />
          </span>
          {/* Same words whether the record is someone else's or does not exist (CMPA1-010). */}
          <FocusHeading as="h1" className="hz-state__title" testId="record-not-found">
            صفحه‌ای با این نشانی پیدا نشد
          </FocusHeading>
          <p className="hz-state__body">
            اگر فکر می‌کنید این پرونده باید در دسترس شما باشد، از فهرست درخواست‌ها یا حیوان‌های خود وارد شوید.
          </p>
          {/* Which kind of record was asked for («پرونده حیوان پیدا نشد»); never whose, or whether it exists. */}
          <p className="hz-state__missing" data-testid="denial-code" data-code={error.code}>
            {error.message}
          </p>
          <div className="hz-state__actions">
            <ButtonLink tone="secondary" href="/requests">
              درخواست‌های من
            </ButtonLink>
            <ButtonLink tone="ghost" href="/dashboard">
              داشبورد
            </ButtonLink>
          </div>
        </div>
      </div>
    </main>
  );
}
