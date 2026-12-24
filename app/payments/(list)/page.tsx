import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { PageHeader } from '../../../src/ui/section-header.tsx';
import { Pagination } from '../../../src/ui/pagination.tsx';
import { PaymentRows } from '../../../src/ui/payment-rows.tsx';
import { db } from '../../../src/db/client.ts';
import { myPayments } from '../../../src/billing/receipts.ts';

export const dynamic = 'force-dynamic';

const fa = (value: bigint | number): string => value.toLocaleString('fa-IR');

/**
 * Everything this account has paid for — Phase 2.5 §9 (PROMPT-015), P05
 * the shared PaymentRows, restacked as cards below 768.
 *
 * Only the account's own payments are listed; the filter is the account id,
 * not a parameter.
 */
export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const guard = await guardRoute('/payments');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const raw = (await searchParams).page;
  const requested = Number(Array.isArray(raw) ? raw[0] : raw);
  const page = Number.isInteger(requested) && requested >= 1 ? requested : 1;
  const result = await myPayments(db(), guard.actor, { page, pageSize: 20 });

  return (
    <PublicShell
      actor={guard.actor}
      title="پرداخت‌ها"
      pathname="/payments"
      header={
        <PageHeader title="پرداخت‌ها" meta={result.total > 0 ? [fa(result.total) + ' پرداخت'] : undefined} />
      }
    >
      {result.items.length === 0 ? (
        <EmptyState
          icon="receipt"
          title="هنوز پرداختی ندارید"
          description="رسید هر پرداخت با شناسه پیگیری اینجا می‌ماند."
        />
      ) : (
        <div data-testid="payment-list">
          <PaymentRows label="پرداخت‌های شما، جدیدترین در بالا" lines={result.items} />
        </div>
      )}

      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        totalPages={result.totalPages}
        hrefFor={(n) => '/payments?page=' + n}
        label="صفحه‌بندی پرداخت‌ها"
      />
    </PublicShell>
  );
}
