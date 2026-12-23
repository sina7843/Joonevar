import { db } from '../../../../src/db/client.ts';
import { guardRoute } from '../../../../src/authz/guard.ts';
import Link from 'next/link';
import { PublicShell } from '../../../../src/ui/shell.tsx';
import { PageHeader } from '../../../../src/ui/section-header.tsx';
import { ButtonLink } from '../../../../src/ui/button.tsx';
import { EmptyState } from '../../../../src/ui/states.tsx';
import { DataTable } from '../../../../src/ui/data-table.tsx';
import { StatusBadge } from '../../../../src/ui/status.tsx';
import { myOrders } from '../../../../src/commerce/cart.ts';
import { type OrderStatus } from '../../../../src/commerce/order-model.ts';

export const dynamic = 'force-dynamic';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');

/**
 * Everything this person has ordered from the shop — PROMPT-010. P05: one
 * DataTable that restacks as the card list below 768 (same row markup, so a
 * row and its link exist once).
 */
export default async function MyOrdersPage() {
  const guard = await guardRoute('/account/orders');
  if (!guard.ok) throw guard.denied;
  const orders = await myOrders(db(), guard.actor);

  return (
    <PublicShell
      actor={guard.actor}
      title="سفارش‌های فروشگاه"
      pathname="/account/orders"
      header={
        <PageHeader
          title="سفارش‌های فروشگاه"
          back={{ href: '/dashboard' }}
          meta={orders.length > 0 ? [fa(orders.length) + ' سفارش'] : undefined}
        />
      }
    >
      {orders.length === 0 ? (
        <div data-testid="orders-empty">
          <EmptyState
            icon="shoppingBag"
            title="هنوز سفارشی ثبت نکرده‌اید."
            description="سفارش‌های فروشگاه پس از پرداخت سبد خرید اینجا می‌آیند."
            action={
              <ButtonLink tone="secondary" href="/shop">
                رفتن به فروشگاه
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <div data-testid="orders-list">
          <DataTable
            label="سفارش‌های فروشگاه"
            rows={orders}
            rowKey={(order) => order.id}
            rowTestId={(order) => 'order-row-' + order.id}
            open
            columns={[
              {
                key: 'order',
                header: 'سفارش',
                lead: true,
                cell: (order) => (
                  <div className="hz-case">
                    <Link className="hz-case__name" href={'/account/orders/' + order.id} data-testid={'order-link-' + order.id}>
                      <bdi dir="ltr">{order.reference}</bdi>
                    </Link>
                    <span className="hz-case__sub">{order.createdAt.toLocaleDateString('fa-IR-u-ca-persian')}</span>
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'وضعیت',
                cell: (order) => (
                  <span data-testid={'order-status-' + order.id}>
                    <StatusBadge status={order.status as OrderStatus} size="sm" />
                  </span>
                ),
              },
              {
                key: 'owner',
                header: 'اقدام بعدی با',
                cell: (order) =>
                  (order.status as OrderStatus) === 'PENDING_PAYMENT' ? (
                    <span className="hz-owner hz-owner--inline hz-owner--you">
                      <span className="hz-owner__who">شما</span>
                    </span>
                  ) : (
                    '—'
                  ),
              },
              { key: 'total', header: 'مبلغ', numeric: true, cell: (order) => fa(order.grandTotalToman) + ' تومان' },
            ]}
          />
        </div>
      )}
    </PublicShell>
  );
}
