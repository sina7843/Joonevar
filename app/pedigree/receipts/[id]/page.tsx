import { notFound as pageNotFound } from 'next/navigation';
import { isUuid } from '../../../../src/domain/ids.ts';
import Link from 'next/link';
import { eq, inArray } from 'drizzle-orm';
import { guardRoute } from '../../../../src/authz/guard.ts';
import { AccessDenied, RecordNotFound } from '../../../../src/ui/access-denied.tsx';
import { AppError } from '../../../../src/domain/errors.ts';
import { PublicShell } from '../../../../src/ui/shell.tsx';
import { Card } from '../../../../src/ui/card.tsx';
import { Alert } from '../../../../src/ui/alert.tsx';
import { ActionOwner, Identifier, StatusBadge } from '../../../../src/ui/status.tsx';
import { NeedsCorrectionState } from '../../../../src/ui/states.tsx';
import { db } from '../../../../src/db/client.ts';
import { animals } from '../../../../src/db/schema/animals.ts';
import { samples } from '../../../../src/db/schema/clinical.ts';
import { ownerReceipt, receiptItems } from '../../../../src/genetics/service.ts';
import { SAMPLE_STATUS_FA, type SampleStatusName } from '../../../../src/domain/microchip.ts';
import { ReceiptForms } from '../../forms.tsx';
import { PageHeader } from '../../../../src/ui/section-header.tsx';
import { SectionHeader } from '../../../../src/ui/section-header.tsx';

export const dynamic = 'force-dynamic';

/**
 * One receipt and the samples it pays for — §14.1, §14.4.
 *
 * A receipt that needs correction is fixed in place: the same record, the same
 * sample codes, with the centre's reason kept beside it.
 */
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A segment that cannot be an id is a missing page, not a server error.
  if (!isUuid(id)) pageNotFound();
  const guard = await guardRoute('/pedigree/receipts/' + id);
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  let receipt;
  try {
    receipt = await ownerReceipt(db(), guard.actor, id);
  } catch (error) {
    if (error instanceof AppError && error.code === 'NOT_FOUND') return <RecordNotFound error={error} />;
    throw error;
  }

  const items = await receiptItems(db(), receipt.id);
  const animalRows = items.length
    ? await db()
        .select({ id: animals.id, name: animals.name })
        .from(animals)
        .where(
          inArray(
            animals.id,
            items.map((i) => i.animalId),
          ),
        )
    : [];
  const sampleRows = items.length
    ? await db()
        .select()
        .from(samples)
        .where(
          inArray(
            samples.id,
            items.map((i) => i.sampleId),
          ),
        )
    : [];

  const editable = receipt.status === 'DRAFT' || receipt.status === 'NEEDS_CORRECTION';

  return (
    <PublicShell
      actor={guard.actor}
      title="فیش مرکز ژنتیک"
      pathname={'/pedigree/receipts/' + id}
      header={<PageHeader crumbs={[{ href: '/dashboard', name: 'خانه' }, { href: '/pedigree', name: 'شجره‌نامه' }, { name: 'فیش مرکز ژنتیک' }]} title={'فیش مرکز ژنتیک'} back={{ href: '/pedigree' }} />}
    >
      <div className="space-y-lg">
        <Card>
          <div className="flex items-start justify-between gap-md">
            <h2 className="hz-card__title">وضعیت فیش</h2>
            <span data-testid="receipt-status">
              <StatusBadge status={receipt.status} />
            </span>
          </div>
          {receipt.reasonFa && receipt.status !== 'NEEDS_CORRECTION' ? (
            <p className="mt-md text-body-sm" data-testid="receipt-reason">
              {receipt.reasonFa}
            </p>
          ) : null}
          {receipt.status === 'NEEDS_CORRECTION' ? (
            <div className="mt-lg space-y-md">
              <ActionOwner owner="USER" />
              <NeedsCorrectionState
                reason={receipt.reasonFa ?? 'دلیل ثبت نشده است.'}
                reasonTestId="receipt-reason"
                reviewer="مرکز ژنتیک"
                reviewedAt={receipt.reviewedAt}
                note="فایل قبلی شما حفظ شده است؛ همین فیش را اصلاح و دوباره ارسال کنید."
                correctionHref="#correction"
              />
            </div>
          ) : null}
          {receipt.status === 'APPROVED' ? (
            <Alert tone="info" title="پرداخت صدور سند جداست">
              <span data-testid="receipt-approved-note">
                تأیید فیش مرکز، پرداخت صدور شجره‌نامه در هم‌زیست نیست. پردازش نمونه مستقل از آن پرداخت انجام می‌شود.
              </span>
            </Alert>
          ) : null}
        </Card>

        <Card>
          <SectionHeader title="نمونه‌های این فیش" size="sm" as="h3" />
          <ul className="mt-md space-y-sm text-body-sm" data-testid="receipt-samples">
            {items.map((item) => {
              const sample = sampleRows.find((s) => s.id === item.sampleId);
              const name = animalRows.find((a) => a.id === item.animalId)?.name ?? 'بدون نام';
              return (
                <li key={item.id} className="flex items-center justify-between gap-md">
                  <span>
                    {name} · {sample ? <Identifier value={sample.trackingCode} /> : '—'}
                  </span>
                  <span className="text-text-secondary" data-testid={'sample-state-' + item.animalId}>
                    {sample ? SAMPLE_STATUS_FA[sample.status as SampleStatusName] : '—'}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-lg text-caption text-text-secondary">
            همان کد رهگیری نمونه در تمام مسیر می‌ماند؛ ارسال و دریافت رویدادهای همان کد هستند.
          </p>
        </Card>

        <ReceiptForms receiptId={receipt.id} canEdit={editable} hasFile={receipt.fileId !== null} />

        {receipt.fileId ? (
          <Card>
            <SectionHeader title="مدارک" size="sm" as="h3" />
            <p className="mt-md text-body-sm">
              <Link href={'/api/files/' + receipt.fileId} className="hz-link" data-testid="receipt-file-link">
                مشاهده فیش بارگذاری‌شده
              </Link>
            </p>
          </Card>
        ) : null}
      </div>
    </PublicShell>
  );
}
