import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { StatusBadge } from '../../../src/ui/status.tsx';
import { PageHeader } from '../../../src/ui/section-header.tsx';
import { Pagination } from '../../../src/ui/pagination.tsx';
import { DataTable } from '../../../src/ui/data-table.tsx';
import { db } from '../../../src/db/client.ts';
import { myPayments } from '../../../src/billing/receipts.ts';
import { formatInstantFa } from '../../../src/content/model.ts';

export const dynamic = 'force-dynamic';

const fa = (value: bigint | number): string => value.toLocaleString('fa-IR');

/**
 * Everything this account has paid for — Phase 2.5 §9 (PROMPT-015), P05
 * DataTable with PaymentRow cells, restacked as cards below 768.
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
      title="پرداخت‌ها و رسیدها"
      pathname="/payments"
      header={
        <PageHeader title="پرداخت‌ها و رسیدها" meta={result.total > 0 ? [fa(result.total) + ' پرداخت'] : undefined} />
      }
    >
      <p className="text-body-sm text-text-secondary">
        هر پرداخت با مبلغی که در لحظه شروع آن قفل شده ثبت می‌شود. پرداخت وقتی «پرداخت‌شده» است که سرور آن را با درگاه
        تأیید کرده باشد، نه وقتی مرورگر از درگاه برگشته باشد.
      </p>

      {result.items.length === 0 ? (
        <EmptyState
          title="هنوز پرداختی ثبت نشده است"
          description="پرداخت‌های شما پس از شروع، همین‌جا با وضعیت و رسیدشان دیده می‌شوند."
        />
      ) : (
        <div data-testid="payment-list">
          <DataTable
            label="پرداخت‌های من"
            rows={result.items}
            rowKey={(line) => line.batchId}
            columns={[
              {
                key: 'service',
                header: 'خدمت',
                lead: true,
                cell: (line) => (
                  <span className="hz-payment">
                    <Link
                      href={'/payments/' + line.batchId}
                      className="hz-case__name hz-payment__service"
                      data-testid={'payment-' + line.batchId}
                    >
                      {line.serviceFa}
                    </Link>
                    <span className="hz-payment__date">{formatInstantFa(line.createdAt)}</span>
                  </span>
                ),
              },
              {
                key: 'ref',
                header: 'کد پیگیری درگاه',
                cell: (line) =>
                  line.providerRef ? (
                    <bdi className="hz-id hz-payment__id" dir="ltr">
                      {line.providerRef}
                    </bdi>
                  ) : (
                    '—'
                  ),
              },
              {
                key: 'amount',
                header: 'مبلغ',
                numeric: true,
                cell: (line) => <span className="hz-payment__amount">{fa(line.totalToman) + ' تومان'}</span>,
              },
              { key: 'status', header: 'وضعیت', cell: (line) => <StatusBadge size="sm" status={line.status} /> },
            ]}
          />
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
