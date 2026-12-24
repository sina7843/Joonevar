import Link from 'next/link';
import { PublicShell } from '../../../../src/ui/shell.tsx';
import { PageHeader, SectionHeader } from '../../../../src/ui/section-header.tsx';
import { db } from '../../../../src/db/client.ts';
import { guardRoute } from '../../../../src/authz/guard.ts';
import { Card } from '../../../../src/ui/card.tsx';
import { Alert } from '../../../../src/ui/alert.tsx';
import { StatusBadge } from '../../../../src/ui/status.tsx';
import { myStores } from '../../../../src/commerce/sellers.ts';
import { financeFor } from '../../../../src/commerce/ledger.ts';
import {
  CADENCE_FA,
  LEDGER_BUCKET_FA,
  LEDGER_KIND_FA,
  PAYOUT_BLOCKER_FA,
  SETTLEMENT_STATUS_FA,
  type Cadence,
  type LedgerBucket,
  type LedgerKind,
  type PayoutBlocker,
  type SettlementStatus,
} from '../../../../src/commerce/fulfilment-model.ts';
import { DataTable } from '../../../../src/ui/data-table.tsx';
import { Pagination } from '../../../../src/ui/pagination.tsx';
import { hrefWith, pageSlice, param } from '../../../../src/ui/queue-head.tsx';
import { CadenceForm } from '../../../../src/commerce/finance-forms.tsx';
import { requestCadenceAction } from '../../orders/finance-actions.ts';

export const dynamic = 'force-dynamic';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');

/**
 * One shop's own money — PROMPT-011.
 *
 * Four balances, every one of them the sum of the entries below it rather
 * than a number anybody wrote, so any figure here can be traced to the event
 * that made it.
 */
export default async function SellerFinancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const guard = await guardRoute('/account/seller/finance');
  if (!guard.ok) throw guard.denied;

  const stores = await myStores(db(), guard.actor);
  const search = await searchParams;
  const requested = String(search.store ?? '');
  const store = stores.find((row) => row.id === requested) ?? stores[0] ?? null;
  if (store === null) {
    return (
      <PublicShell actor={guard.actor} title="مالی فروشگاه" pathname="/account/seller" header={<PageHeader title="مالی فروشگاه" back={{ href: '/account/seller', label: 'فروشگاه من' }} />}>
        <div className="space-y-xl">
          <p className="text-body-sm text-text-secondary" data-testid="finance-no-store">
            هنوز فروشگاهی ندارید.
          </p>
        </div>
      </PublicShell>
    );
  }

  const view = await financeFor(db(), guard.actor, store.id);
  const ledger = pageSlice(view.entries, param(search.page));

  return (
    <PublicShell actor={guard.actor} title="مالی فروشگاه" pathname="/account/seller" header={<PageHeader title="مالی فروشگاه" back={{ href: '/account/seller', label: 'فروشگاه من' }} />}>
      <div className="space-y-xl">
        <p>
          <Link href="/account/seller" className="hz-link hz-link--standalone" data-testid="back-to-store">
            بازگشت به فروشگاه من
          </Link>
        </p>

        <Card>
          <SectionHeader size="sm" title="موجودی‌ها" />
          <p className="mt-2xs text-caption text-text-secondary" data-testid="balances-note">
            هیچ‌کدام از این عددها جایی نوشته نشده‌اند؛ هرکدام جمع ردیف‌های دفتر زیر است.
          </p>
          <dl className="mt-md grid grid-cols-2 gap-sm md:grid-cols-4" data-testid="balances">
            {(['PENDING', 'HELD', 'AVAILABLE', 'DEBT'] as LedgerBucket[]).map((bucket) => (
              <div key={bucket} className="hz-stat-tile">
                <dt className="hz-stat-tile__label">{LEDGER_BUCKET_FA[bucket]}</dt>
                <dd className="hz-stat-tile__value hz-stat-tile__value--long" data-testid={'balance-' + bucket}>
                  {fa(view.balances[bucket])} تومان
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <SectionHeader size="sm" title="تسویه" />
          <p className="mt-2xs text-body-sm" data-testid="settlement-preview">
            دوره فعلی: {CADENCE_FA[view.preview.cadence as Cadence]} — پایان دوره جاری{' '}
            {view.preview.periodEnd.toLocaleDateString('fa-IR', { timeZone: 'Asia/Tehran' })} — قابل واریز {fa(view.preview.payoutToman)} تومان
          </p>
          {view.preview.blockers.length > 0 ? (
            <Alert tone="info" title="در حال حاضر تسویه انجام نمی‌شود">
              <ul data-testid="settlement-blockers">
                {view.preview.blockers.map((blocker) => (
                  <li key={blocker} className="text-body-sm">
                    {PAYOUT_BLOCKER_FA[blocker as PayoutBlocker] ?? blocker}
                  </li>
                ))}
              </ul>
            </Alert>
          ) : null}
          {view.accountLocked ? (
            <Alert tone="warning" title="حساب بانکی تا پایان تسویه جاری قفل است">
              <span data-testid="account-locked">
                تا ثبت واریز و مغایرت‌گیری دسته باز، تغییر شماره شبا ممکن نیست.
              </span>
            </Alert>
          ) : null}
          <div className="mt-lg">
            <CadenceForm
              action={requestCadenceAction}
              sellerId={store.id}
              current={view.preview.cadence}
            />
          </div>
        </Card>

        <Card>
          <SectionHeader size="sm" title="دسته‌های تسویه" />
          {view.batches.length === 0 ? (
            <p className="mt-2xs text-caption text-text-secondary" data-testid="batches-empty">
              هنوز دسته تسویه‌ای ساخته نشده است.
            </p>
          ) : (
            <div className="mt-md" data-testid="batches">
              <DataTable
                label="دسته‌های تسویه"
                rows={view.batches}
                rowKey={(batch) => batch.id}
                rowTestId={(batch) => 'batch-' + batch.id}
                columns={[
                  {
                    key: 'reference',
                    header: 'دسته',
                    lead: true,
                    cell: (batch) => (
                      <bdi className="hz-id" dir="ltr">
                        {batch.reference}
                      </bdi>
                    ),
                  },
                  {
                    key: 'status',
                    header: 'وضعیت',
                    cell: (batch) => (
                      <span data-testid={'batch-status-' + batch.id}>
                        {batch.status === 'RECONCILED' ? (
                          // GAPS #4: no dictionary key for RECONCILED
                          <StatusBadge tone="success" size="sm">
                            {SETTLEMENT_STATUS_FA[batch.status as SettlementStatus]}
                          </StatusBadge>
                        ) : (
                          <StatusBadge status={batch.status} size="sm" />
                        )}
                      </span>
                    ),
                  },
                  { key: 'total', header: 'مبلغ', numeric: true, cell: (batch) => fa(batch.totalToman) + ' تومان' },
                  {
                    key: 'bank',
                    header: 'پیگیری بانکی',
                    cell: (batch) =>
                      batch.bankReference ? (
                        <bdi className="hz-id" dir="ltr">
                          {batch.bankReference}
                        </bdi>
                      ) : (
                        '—'
                      ),
                  },
                ]}
              />
            </div>
          )}
        </Card>

        <Card>
          <SectionHeader size="sm" title="دفتر مالی" />
          {view.entries.length === 0 ? (
            <p className="mt-2xs text-caption text-text-secondary" data-testid="ledger-empty">
              هنوز ردیفی در دفتر مالی این فروشگاه ثبت نشده است.
            </p>
          ) : (
            <div className="mt-md space-y-md" data-testid="ledger">
              <DataTable
                label="دفتر مالی"
                rows={ledger.items}
                rowKey={(entry) => entry.id}
                rowTestId={(entry) => 'ledger-entry-' + entry.id}
                columns={[
                  { key: 'kind', header: 'رویداد', lead: true, cell: (entry) => LEDGER_KIND_FA[entry.kind as LedgerKind] },
                  { key: 'date', header: 'تاریخ', cell: (entry) => entry.createdAt.toLocaleDateString('fa-IR', { timeZone: 'Asia/Tehran' }) },
                  { key: 'bucket', header: 'موجودی', cell: (entry) => LEDGER_BUCKET_FA[entry.bucket as LedgerBucket] },
                  { key: 'amount', header: 'مبلغ', numeric: true, cell: (entry) => fa(entry.amountToman) + ' تومان' },
                  { key: 'text', header: 'شرح', cell: (entry) => entry.descriptionFa },
                ]}
              />
              {ledger.totalPages > 1 ? (
                <Pagination
                  label="صفحه‌بندی دفتر مالی"
                  page={ledger.page}
                  pageSize={ledger.pageSize}
                  total={ledger.total}
                  totalPages={ledger.totalPages}
                  hrefFor={(target) => hrefWith('/account/seller/finance', { store: requested || undefined }, { page: target > 1 ? String(target) : undefined })}
                />
              ) : null}
            </div>
          )}
        </Card>
      </div>
    </PublicShell>
  );
}
