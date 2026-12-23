import Link from 'next/link';
import { PublicShell } from '../../../../src/ui/shell.tsx';
import { PageHeader, SectionHeader } from '../../../../src/ui/section-header.tsx';
import { db } from '../../../../src/db/client.ts';
import { guardRoute } from '../../../../src/authz/guard.ts';
import { Alert } from '../../../../src/ui/alert.tsx';
import { ActionOwner, StatusBadge, type ActionOwnerKind } from '../../../../src/ui/status.tsx';
import { myStores } from '../../../../src/commerce/sellers.ts';
import { sellerOrders, type SellerOrderView } from '../../../../src/commerce/orders.ts';
import { subOrderIsOpen, type SubOrderStatus } from '../../../../src/commerce/order-model.ts';
import { RecordList, type RawSearch } from '../../../../src/ui/record-list.tsx';
import { familyOfRow } from '../../../../src/ui/record-list-model.ts';
import { SubOrderMoveForm } from '../../../../src/commerce/order-forms.tsx';
import { moveAsSellerAction } from '../../orders/actions.ts';

export const dynamic = 'force-dynamic';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');

/** The shop moves an open sub-order until it is on its way; then the buyer confirms, and Hamzist settles an argument. */
function ownerOf({ subOrder }: SellerOrderView): ActionOwnerKind | null {
  if (!subOrderIsOpen(subOrder.status as SubOrderStatus)) return null;
  return subOrder.status === 'SHIPPED' ? 'COUNTERPARTY' : subOrder.status === 'DISPUTED' ? 'SYSTEM' : 'USER';
}

/**
 * A shop's own queue — PROMPT-010.
 *
 * Each row is one sub-order: what was bought from this shop, what this shop
 * is owed for it, and the name, telephone and address the parcel goes to.
 * What else was in the buyer's basket, which other shops were in it and what
 * the whole order came to are not here, because none of that is needed to
 * send a parcel.
 */
export default async function SellerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearch>;
}) {
  const guard = await guardRoute('/account/seller/orders');
  if (!guard.ok) throw guard.denied;

  const stores = await myStores(db(), guard.actor);
  const search = await searchParams;
  const requested = String(search.store ?? '');
  const store = stores.find((row) => row.id === requested) ?? stores[0] ?? null;

  if (store === null) {
    return (
      <PublicShell actor={guard.actor} title="سفارش‌های فروشگاه" pathname="/account/seller" header={<PageHeader title="سفارش‌های فروشگاه" back={{ href: '/account/seller', label: 'فروشگاه من' }} />}>
        <p className="text-body-sm text-text-secondary" data-testid="seller-orders-no-store">
          هنوز فروشگاهی ندارید.
        </p>
      </PublicShell>
    );
  }

  const orders = await sellerOrders(db(), guard.actor, store.id);

  return (
    <PublicShell actor={guard.actor} title="سفارش‌های فروشگاه" pathname="/account/seller" header={<PageHeader title="سفارش‌های فروشگاه" back={{ href: '/account/seller', label: 'فروشگاه من' }} />}>
      <div className="space-y-xl">
      <SectionHeader title={'سفارش‌های ' + (store.displayNameFa ?? 'فروشگاه')} />

      {stores.length > 1 ? (
        <nav className="hz-rail flex gap-sm" data-testid="seller-order-stores">
          {stores.map((row) => (
            <Link
              key={row.id}
              href={'/account/seller/orders?store=' + row.id}
              className="whitespace-nowrap rounded-full border border-border-default px-md py-2xs text-caption"
            >
              {row.displayNameFa ?? 'فروشگاه'}
            </Link>
          ))}
        </nav>
      ) : null}

      <Alert tone="info" title="اطلاعات خریدار فقط برای ارسال همین زیرسفارش در اختیار شماست">
        <span data-testid="seller-privacy-note">
          نام، تلفن و نشانی گیرنده برای تحویل کالا نمایش داده می‌شود. بقیه سبد خرید و خریدهای او از فروشگاه‌های
          دیگر در دسترس شما نیست.
        </span>
      </Alert>

      {orders.length === 0 ? (
        <p className="text-body-sm text-text-secondary" data-testid="seller-orders-empty">
          هنوز سفارشی برای این فروشگاه ثبت نشده است.
        </p>
      ) : (
        <RecordList path="/account/seller/orders" search={search} label="سفارش‌ها" familyOf={(row) => familyOfRow(row.subOrder.status, ownerOf(row))} rows={orders}>
          {(items) => (
            <ul className="hz-cardlist" data-testid="seller-orders">
              {items.map((row) => (
                <li
                  key={row.subOrder.id}
                  className="hz-cardlist__item"
                  data-testid={'seller-suborder-' + row.subOrder.id}
                >
                  <header className="flex flex-wrap items-center justify-between gap-sm">
                    <h3 className="text-label-lg" data-testid={'seller-ref-' + row.subOrder.id}>
                      <bdi className="hz-id" dir="ltr">
                        {row.subOrder.reference}
                      </bdi>
                    </h3>
                    <span data-testid={'seller-state-' + row.subOrder.id}>
                      <StatusBadge status={row.subOrder.status} />
                    </span>
                  </header>
                  {ownerOf(row) ? <ActionOwner owner={ownerOf(row)!} /> : null}

                  <ul className="space-y-2xs text-body-sm" data-testid={'seller-items-' + row.subOrder.id}>
                    {row.items.map((item) => (
                      <li key={item.id}>
                        {item.productNameFa}
                        {item.variantLabelFa ? ' — ' + item.variantLabelFa : ''} ({item.skuCode}) × {fa(item.quantity)}
                      </li>
                    ))}
                  </ul>

                  <dl className="grid gap-2xs text-body-sm" data-testid={'seller-money-' + row.subOrder.id}>
                    <div className="flex justify-between">
                      <dt>مبلغ پرداختی خریدار برای این زیرسفارش</dt>
                      <dd>{fa(row.subOrder.buyerTotalToman)} تومان</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>کارمزد همزیست ({fa(row.subOrder.commissionPercentBp / 100)}٪)</dt>
                      <dd>{fa(row.subOrder.commissionToman)} تومان</dd>
                    </div>
                    <div className="flex justify-between text-label-sm">
                      <dt>سهم شما</dt>
                      <dd data-testid={'seller-payout-' + row.subOrder.id}>{fa(row.subOrder.payoutToman)} تومان</dd>
                    </div>
                  </dl>

                  <section className="space-y-2xs">
                    <h4 className="text-label-sm">گیرنده</h4>
                    <p className="text-body-sm" data-testid={'seller-contact-' + row.subOrder.id}>
                      {row.contact.recipientNameFa} — {row.contact.recipientPhone}
                      <br />
                      {[row.contact.provinceFa, row.contact.cityFa].filter(Boolean).join('، ')} {row.contact.addressFa}
                      {row.contact.postalCode ? ' — کد پستی ' + row.contact.postalCode : ''}
                    </p>
                    {row.contact.noteFa ? (
                      <p className="text-caption text-text-secondary">توضیح خریدار: {row.contact.noteFa}</p>
                    ) : null}
                  </section>

                  {row.subOrder.acceptanceDueAt && row.subOrder.status === 'PAID' ? (
                    <p className="text-caption text-status-error-text" data-testid={'seller-due-' + row.subOrder.id}>
                      مهلت پذیرش: {row.subOrder.acceptanceDueAt.toLocaleString('fa-IR', { timeZone: 'Asia/Tehran' })} — پس از آن این زیرسفارش
                      به‌صورت خودکار لغو و مبلغش بازگردانده می‌شود.
                    </p>
                  ) : null}

                  <SubOrderMoveForm
                    action={moveAsSellerAction}
                    subOrderId={row.subOrder.id}
                    moves={row.moves}
                    testPrefix="seller-move"
                  />
                </li>
              ))}
            </ul>
          )}
        </RecordList>
      )}
      </div>
    </PublicShell>
  );
}
