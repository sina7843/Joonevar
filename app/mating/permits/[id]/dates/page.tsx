import { notFound as pageNotFound } from 'next/navigation';
import { isUuid } from '../../../../../src/domain/ids.ts';
import Link from 'next/link';
import { guardRoute } from '../../../../../src/authz/guard.ts';
import { AccessDenied, RecordNotFound } from '../../../../../src/ui/access-denied.tsx';
import { AppError } from '../../../../../src/domain/errors.ts';
import { PublicShell } from '../../../../../src/ui/shell.tsx';
import { Card } from '../../../../../src/ui/card.tsx';
import { Alert } from '../../../../../src/ui/alert.tsx';
import { StatusBadge } from '../../../../../src/ui/status.tsx';
import { db } from '../../../../../src/db/client.ts';
import { permitForParty, PERMIT_STATUS_FA } from '../../../../../src/mating/permits.ts';
import { datesOfPermit, declarerNames, pendingDate } from '../../../../../src/mating/dates.ts';
import { cooldownAdvisoryForAnimals, NO_BASIS_NOTE_FA } from '../../../../../src/mating/cooldown.ts';
import { formatCivilDateFa } from '../../../../../src/domain/calendar.ts';
import { DeclareDateForm, RespondToDateForm } from '../../../dates-forms.tsx';
import { DateHistory } from '../../../date-history.tsx';
import { PageHeader } from '../../../../../src/ui/section-header.tsx';
import { SectionHeader } from '../../../../../src/ui/section-header.tsx';

export const dynamic = 'force-dynamic';

/**
 * Official mating dates of one permit — §17.1, §17.2.
 *
 * Everything on this page is history: every version stays readable with its
 * declarer, its time and its state, and the newest mutually confirmed date is
 * marked as the official basis for both animals.
 */
export default async function PermitDatesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A segment that cannot be an id is a missing page, not a server error.
  if (!isUuid(id)) pageNotFound();
  const guard = await guardRoute('/mating/permits/' + id + '/dates');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  let permit;
  try {
    permit = await permitForParty(db(), guard.actor, id);
  } catch (error) {
    if (error instanceof AppError && error.code === 'NOT_FOUND') return <RecordNotFound error={error} />;
    throw error;
  }

  if (permit.status !== 'ISSUED') {
    return (
      <PublicShell
        actor={guard.actor}
        title="تاریخ‌های جفت‌گیری"
        pathname={'/mating/permits/' + id + '/dates'}
        header={<PageHeader crumbs={[{ href: '/dashboard', name: 'خانه' }, { href: '/mating/permits', name: 'مجوز رسمی جفت‌گیری' }, { href: '/mating/permits/' + id, name: 'پرونده مجوز' }, { name: 'تاریخ‌های جفت‌گیری' }]} title={'تاریخ‌های جفت‌گیری'} back={{ href: '/mating/permits/' + id }} />}
      >
        <Card>
          <Alert tone="info" title="این پرونده هنوز مجوز صادرشده ندارد">
            <span data-testid="dates-locked">
              اعلام تاریخ رسمی فقط پس از صدور مجوز ممکن است. وضعیت فعلی پرونده: {PERMIT_STATUS_FA[permit.status]}.
            </span>
          </Alert>
          <p className="mt-lg text-body-sm">
            <Link href={'/mating/permits/' + id} className="hz-link">
              بازگشت به پرونده مجوز
            </Link>
          </p>
        </Card>
      </PublicShell>
    );
  }

  const [rows, pending, names, advisory] = await Promise.all([
    datesOfPermit(db(), permit.id),
    pendingDate(db(), permit.id),
    declarerNames(db(), permit),
    cooldownAdvisoryForAnimals(db(), [permit.sireAnimalId, permit.damAnimalId]),
  ]);
  const confirmed = rows.filter((row) => row.status === 'CONFIRMED');
  const basis = confirmed.reduce<string | null>(
    (latest, row) => (latest === null || row.matedOn > latest ? row.matedOn : latest),
    null,
  );
  const awaitingMe = pending !== null && pending.declaredByAccountId !== guard.actor.accountId;
  const mineIsPending = pending !== null && pending.declaredByAccountId === guard.actor.accountId;

  return (
    <PublicShell
      actor={guard.actor}
      title="تاریخ‌های جفت‌گیری"
      pathname={'/mating/permits/' + id + '/dates'}
      header={<PageHeader crumbs={[{ href: '/dashboard', name: 'خانه' }, { href: '/mating/permits', name: 'مجوز رسمی جفت‌گیری' }, { href: '/mating/permits/' + id, name: 'پرونده مجوز' }, { name: 'تاریخ‌های جفت‌گیری' }]} title={'تاریخ‌های جفت‌گیری'} back={{ href: '/mating/permits/' + id }} />}
    >
      <div className="space-y-lg">
        <Card>
          <div className="flex items-start justify-between gap-md">
            <div className="min-w-0">
              <SectionHeader title="تاریخ‌های رسمی این پرونده" size="sm" />
              <p className="mt-2xs text-caption text-text-secondary">
                مجوز {permit.permitNo ?? '—'} ·{' '}
                <Link href={'/mating/permits/' + id} className="hz-link">
                  بازگشت به پرونده
                </Link>
              </p>
            </div>
            {/* GAPS #4: no dictionary key for the derived official-basis state */}
            <StatusBadge tone={basis ? 'success' : 'info'}>
              <span data-testid="official-basis">
                {basis ? 'مبنای رسمی: ' + formatCivilDateFa(basis) : 'هنوز تاریخ تأییدشده‌ای نیست'}
              </span>
            </StatusBadge>
          </div>

          {advisory.hasWarning ? (
            <Alert tone="warning" title="هشدار فاصله زمانی (Cooldown)">
              <span data-testid="cooldown-warning">{advisory.messageFa}</span>
            </Alert>
          ) : (
            <p className="mt-lg text-caption text-text-secondary" data-testid="cooldown-no-basis">
              {NO_BASIS_NOTE_FA}
            </p>
          )}
          <p className="mt-sm text-caption text-text-secondary" data-testid="personal-note">
            تاریخ شخصیِ تأییدنشده مبنای رسمی را عوض نمی‌کند؛ فقط تاریخ تأییدشده دوطرفه در این پرونده مبناست.
          </p>
        </Card>

        {awaitingMe && pending ? (
          <RespondToDateForm
            permitId={permit.id}
            declarationId={pending.id}
            version={pending.version}
            matedOn={pending.matedOn}
          />
        ) : null}

        {mineIsPending && pending ? (
          <>
            <Alert tone="info" title="در انتظار پاسخ طرف مقابل">
              <span data-testid="awaiting-counterparty">
                نسخه {pending.version.toLocaleString('fa-IR')} با تاریخ {formatCivilDateFa(pending.matedOn)} برای تأیید طرف مقابل ارسال شده است.
              </span>
            </Alert>
            <DeclareDateForm permitId={permit.id} replacesVersion={pending.version} />
          </>
        ) : (
          <DeclareDateForm permitId={permit.id} />
        )}

        <DateHistory rows={rows} names={names} basis={basis} />
      </div>
    </PublicShell>
  );
}
