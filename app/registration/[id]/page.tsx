import { notFound as pageNotFound } from 'next/navigation';
import { isUuid } from '../../../src/domain/ids.ts';
import Link from 'next/link';
import { eq, inArray } from 'drizzle-orm';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied, RecordNotFound } from '../../../src/ui/access-denied.tsx';
import { notFound as notFoundError } from '../../../src/domain/errors.ts';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { Card } from '../../../src/ui/card.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { ActionOwner, Identifier, StatusBadge } from '../../../src/ui/status.tsx';
import { statusOf } from '../../../src/ui/status-dictionary.ts';
import { db } from '../../../src/db/client.ts';
import { animals } from '../../../src/db/schema/animals.ts';
import { registrationSheets } from '../../../src/db/schema/documents.ts';
import { batchItems, batchTotalToman, findBatch, latestAttempt } from '../../../src/billing/payments.ts';
import { itemsOfBatch, SAMPLE_TAKEN_NOTE_FA } from '../../../src/documents/registration-sheet.ts';
import { configuredMoney, formatTomanFa, tomanFromColumn } from '../../../src/domain/money.ts';
import { CancelSheetPaymentForm, PaySheetBatchForm, RetryIssuanceForm } from './batch-forms.tsx';
import { PageHeader } from '../../../src/ui/section-header.tsx';
import { SectionHeader } from '../../../src/ui/section-header.tsx';
import { CaseHistory, whenFa, type HistoryEntry } from '../../../src/ui/desk.tsx';
import { historyFromAudit, memberSteps } from '../../assoc/audit-history.ts';

export const dynamic = 'force-dynamic';

/** What each recorded step of this request is called on its timeline (CMPB-102). */
const SHEET_STEP_FA: Readonly<Record<string, string>> = {
  PAYMENT_BATCH_CREATED: 'درخواست ثبت شد',
  PAYMENT_ATTEMPT_STARTED: 'پرداخت شروع شد',
  PAYMENT_FAILED: 'پرداخت ناموفق بود',
  PAYMENT_CANCELLED: 'پرداخت لغو شد',
  PAYMENT_VERIFIED: 'پرداخت تأیید شد',
  REGISTRATION_SHEET_ISSUANCE_RETRIED: 'صدور دوباره بررسی شد',
};

const STATE_FA = {
  AWAITING_PAYMENT: 'در انتظار پرداخت',
  AWAITING_ISSUANCE: 'در انتظار صدور',
  ISSUED: 'صادر شد',
  BLOCKED: 'متوقف',
} as const;

/**
 * One registration-sheet checkout — §13, §22, §26.
 *
 * The batch's payment status and each animal's issuance state are shown apart,
 * because they are different facts: a blocked animal never hides the others,
 * and an issued one stays issued whatever happened to its neighbours.
 */
export default async function SheetBatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A segment that cannot be an id is a missing page, not a server error.
  if (!isUuid(id)) pageNotFound();
  const guard = await guardRoute('/registration/' + id);
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const batch = await findBatch(db(), id);
  if (!batch || batch.accountId !== guard.actor.accountId || batch.service !== 'REGISTRATION_SHEET') {
    return <RecordNotFound error={notFoundError('درخواست برگه ثبتی پیدا نشد.')} />;
  }

  const [items, lines, total, attempt, steps] = await Promise.all([
    itemsOfBatch(db(), batch.id),
    batchItems(db(), batch.id),
    batchTotalToman(db(), batch.id),
    latestAttempt(db(), batch.id),
    memberSteps('PAYMENT_BATCH', batch.id),
  ]);

  // The selection lives on the money lines before the payment and on the sheet
  // items after it, so the names are looked up from both.
  const animalIds = [...new Set([...lines.map((l) => l.targetId), ...items.map((i) => i.animalId)])];
  const animalRows = animalIds.length
    ? await db().select({ id: animals.id, name: animals.name }).from(animals).where(inArray(animals.id, animalIds))
    : [];
  const sheets = items.length
    ? await db()
        .select()
        .from(registrationSheets)
        .where(
          inArray(
            registrationSheets.animalId,
            items.map((i) => i.animalId),
          ),
        )
    : [];

  const blocked = items.filter((i) => i.state === 'BLOCKED');
  // Payment steps come from the audit; what happened to each animal comes from its own sheet or blocked item.
  const nameOf = (animalId: string) => animalRows.find((a) => a.id === animalId)?.name ?? 'بدون نام';
  const history: HistoryEntry[] = [
    ...historyFromAudit(steps, SHEET_STEP_FA, false),
    ...sheets
      .filter((sheet) => sheet.batchId === batch.id)
      .map((sheet) => ({ id: sheet.id, title: 'برگه ثبتی ' + nameOf(sheet.animalId) + ' صادر شد', whenFa: whenFa(sheet.issuedAt), at: sheet.issuedAt })),
    ...blocked.map((item) => ({ id: item.id, title: 'صدور برای ' + nameOf(item.animalId) + ' متوقف شد', whenFa: whenFa(item.updatedAt), at: item.updatedAt })),
  ].sort((a, b) => b.at!.getTime() - a.at!.getTime());
  const payable =
    batch.status === 'DRAFT' ||
    batch.status === 'AWAITING_PAYMENT' ||
    batch.status === 'FAILED' ||
    batch.status === 'CANCELLED';

  return (
    <PublicShell
      actor={guard.actor}
      title="درخواست برگه ثبتی"
      pathname={'/registration/' + id}
      header={<PageHeader crumbs={[{ href: '/dashboard', name: 'خانه' }, { href: '/registration', name: 'برگه ثبتی' }, { name: 'درخواست برگه ثبتی' }]} title={'درخواست برگه ثبتی'} back={{ href: '/registration' }} />}
    >
      <div className="space-y-lg">
        <Card>
          <div className="flex items-start justify-between gap-md">
            <SectionHeader title="مرور هزینه" size="sm" />
            <span data-testid="batch-status">
              <StatusBadge status={batch.status} />
            </span>
          </div>
          {/* Until it is paid the next move is the owner's (RTU-011). */}
          {batch.status !== 'PAID' ? (
            <div className="mt-lg" data-testid="batch-owner">
              <ActionOwner owner="USER" />
            </div>
          ) : null}

          {/*
           * The breakdown is built from the priced money lines, because before
           * the payment those are the only record of what was selected
           * (DEC-0141) — the document records come into being with the payment.
           */}
          <ul className="mt-lg space-y-sm text-body-sm" data-testid="sheet-breakdown">
            {lines.map((line) => {
              const name = animalRows.find((a) => a.id === line.targetId)?.name ?? 'بدون نام';
              return (
                <li key={line.id} className="flex items-center justify-between gap-md">
                  <span>{name}</span>
                  <span className="text-text-secondary">{formatTomanFa(tomanFromColumn(line.amountToman))}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-lg text-body-sm">
            جمع کل: <span data-testid="sheet-total">{formatTomanFa(configuredMoney(total))}</span>
          </p>
          <p className="mt-2xs text-caption text-text-secondary">مبلغ خدمت دامپزشک جدا است و در این پرداخت نیست.</p>

          {payable ? (
            <>
              <PaySheetBatchForm batchId={batch.id} total={formatTomanFa(configuredMoney(total))} />
              {attempt && attempt.status === 'PENDING' ? <CancelSheetPaymentForm batchId={batch.id} /> : null}
            </>
          ) : null}
        </Card>

        {batch.status === 'FAILED' || batch.status === 'CANCELLED' ? (
          <Alert tone="warning" title="پرداخت انجام نشد">
            حیوان‌های انتخاب‌شده و مبلغ هر قلم حفظ شده است؛ می‌توانید دوباره تلاش کنید.
          </Alert>
        ) : null}

        <Card>
          <SectionHeader title="وضعیت صدور هر حیوان" size="sm" />
          <p className="mt-md text-caption text-text-secondary">
            وضعیت هر حیوان مستقل است؛ توقف یکی، صدور بقیه را متوقف نمی‌کند.
          </p>
          {items.length === 0 ? (
            <p className="mt-lg text-body-sm text-text-secondary" data-testid="sheet-items-pending">
              تا تأیید پرداخت روی سرور، هیچ رکورد سندی ساخته نمی‌شود. پس از تأیید، وضعیت هر حیوان همین‌جا می‌آید.
            </p>
          ) : null}
          <ul className="mt-lg space-y-lg" data-testid="sheet-items">
            {items.map((item) => {
              const name = animalRows.find((a) => a.id === item.animalId)?.name ?? 'بدون نام';
              const sheet = sheets.find((s) => s.animalId === item.animalId);
              return (
                <li key={item.id} className="rounded-lg border border-border-default p-lg">
                  <div className="flex items-start justify-between gap-md">
                    <span className="text-body-sm">{name}</span>
                    <span data-testid={'item-state-' + item.animalId}>
                      {statusOf(item.state) ? (
                        <StatusBadge status={item.state} />
                      ) : (
                        // GAPS #4: no dictionary key for AWAITING_ISSUANCE, BLOCKED
                        <StatusBadge tone={item.state === 'BLOCKED' ? 'warning' : 'info'}>{STATE_FA[item.state]}</StatusBadge>
                      )}
                    </span>
                  </div>
                  {item.blockedReasonFa ? (
                    <p className="mt-sm text-caption text-text-secondary" data-testid={'item-reason-' + item.animalId}>
                      {item.blockedReasonFa} پرداخت این قلم محفوظ است.
                    </p>
                  ) : null}
                  {sheet ? (
                    <p className="mt-sm text-body-sm">
                      <Link
                        href={'/documents/' + sheet.id}
                        className="hz-link"
                        data-testid={'open-sheet-' + item.animalId}
                      >
                        مشاهده برگه ثبتی
                      </Link>{' '}
                      · <Identifier value={sheet.sheetNo} />
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>

          {batch.status === 'PAID' && blocked.length > 0 ? <RetryIssuanceForm batchId={batch.id} /> : null}
        </Card>

        {batch.status === 'PAID' ? (
          <Alert tone="info" title="برگه ثبتی نتیجه ژنتیک نیست">
            <span data-testid="sheet-parentage-note">{SAMPLE_TAKEN_NOTE_FA}</span>
          </Alert>
        ) : null}

        <Card>
          <SectionHeader title="تاریخچه پرونده" size="sm" />
          <div className="mt-md" data-testid="sheet-history">
            <CaseHistory entries={history} />
          </div>
        </Card>
      </div>
    </PublicShell>
  );
}
