import { notFound as pageNotFound } from 'next/navigation';
import { isUuid } from '../../../../src/domain/ids.ts';
import { notFound } from 'next/navigation';
import { PublicShell } from '../../../../src/ui/shell.tsx';
import { db } from '../../../../src/db/client.ts';
import { guardRoute } from '../../../../src/authz/guard.ts';
import { Alert } from '../../../../src/ui/alert.tsx';
import { Card } from '../../../../src/ui/card.tsx';
import { PageHeader, SectionHeader } from '../../../../src/ui/section-header.tsx';
import { Icon } from '../../../../src/ui/icon.tsx';
import { ActionOwner, StatusBadge } from '../../../../src/ui/status.tsx';
import { AppError } from '../../../../src/domain/errors.ts';
import { orderForBuyer, subOrderHistory } from '../../../../src/commerce/orders.ts';
import {
  SUB_ORDER_STATUS_FA,
  type SubOrderStatus,
} from '../../../../src/commerce/order-model.ts';
import { OrderActionForm, SubOrderMoveForm } from '../../../../src/commerce/order-forms.tsx';
import { cancelOrderAction, moveAsBuyerAction, retryOrderPaymentAction } from '../actions.ts';
import { ReturnRequestForm } from '../../../../src/commerce/finance-forms.tsx';
import { requestReturnAction } from '../finance-actions.ts';
import { RETURN_RULE_FA, type ReturnRule } from '../../../../src/commerce/fulfilment-model.ts';
import { CaseHistory, whenFa } from '../../../../src/ui/desk.tsx';
import { historyFromAudit, memberSteps } from '../../../assoc/audit-history.ts';

export const dynamic = 'force-dynamic';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');

/** What each recorded step of the order itself is called on its timeline (CMPB-102); each shop's steps stay on its sub-order. */
const ORDER_STEP_FA: Readonly<Record<string, string>> = {
  COMMERCE_ORDER_PLACED: 'سفارش ثبت شد',
  COMMERCE_ORDER_PAID: 'پرداخت تأیید شد',
  COMMERCE_ORDER_CANCELLED: 'سفارش لغو شد',
};

/**
 * One order, with each shop's part shown separately — PROMPT-010. P06 record
 * file: the sub-orders (DS *SubOrderCard*) in the main column, the payment
 * status, total and the one next move in the side column.
 *
 * The parent says what was paid and where it is going. Everything that can
 * still move — accepted, preparing, shipped, returned — belongs to a shop's
 * own sub-order and is shown and acted on there, because that is where those
 * facts actually live.
 */
/** SubOrderCard track positions (README table): 0–5 on the delivery path, absent off it. */
const TRACK_STEP: Readonly<Record<string, number>> = {
  PENDING_PAYMENT: 0,
  PAID: 1,
  ACCEPTED_BY_SELLER: 2,
  PREPARING: 3,
  SHIPPED: 4,
  DELIVERED: 5,
};
/** «اقدام بعدی با» per status, the buyer's view (README table); a finished sub-order has no next actor. */
const NEXT_OWNER: Readonly<Record<string, { owner: 'USER' | 'COUNTERPARTY' | 'SYSTEM'; label?: string }>> = {
  PENDING_PAYMENT: { owner: 'USER' },
  PAID: { owner: 'COUNTERPARTY', label: 'فروشنده (پذیرش)' },
  ACCEPTED_BY_SELLER: { owner: 'COUNTERPARTY', label: 'فروشنده' },
  PREPARING: { owner: 'COUNTERPARTY', label: 'فروشنده' },
  SHIPPED: { owner: 'COUNTERPARTY', label: 'شرکت حمل' },
  RETURN_REQUESTED: { owner: 'COUNTERPARTY', label: 'فروشنده' },
  DISPUTED: { owner: 'SYSTEM' },
};
const TRACK_LABEL = ['در انتظار پرداخت', 'پرداخت شد', 'فروشنده پذیرفت', 'در حال آماده‌سازی', 'ارسال شد', 'تحویل شد'];

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const guard = await guardRoute('/account/orders');
  if (!guard.ok) throw guard.denied;
  const { id } = await params;
  // A segment that cannot be an id is a missing page, not a server error.
  if (!isUuid(id)) pageNotFound();

  let view;
  try {
    view = await orderForBuyer(db(), guard.actor, id);
  } catch (error) {
    if (error instanceof AppError && error.code === 'NOT_FOUND') notFound();
    throw error;
  }
  const { order, parts } = view;
  // orderForBuyer has authorized this order, so its steps are the buyer's to read.
  const orderSteps = await memberSteps('COMMERCE_ORDER', order.id);
  const histories = await Promise.all(
    parts.map(
      async (part) => [part.subOrder.id, await subOrderHistory(db(), guard.actor, part.subOrder.id)] as const,
    ),
  );
  const historyOf = new Map(histories);
  const pending = order.status === 'PENDING_PAYMENT';

  return (
    <PublicShell
      actor={guard.actor}
      title={'سفارش ' + order.reference}
      pathname="/account/orders"
      header={
        <div>
          <PageHeader
            crumbs={[{ href: '/dashboard', name: 'خانه' }, { href: '/account/orders', name: 'سفارش‌ها' }, { name: order.reference }]}
            title={
              <span data-testid="order-reference">
                سفارش <bdi dir="ltr">{order.reference}</bdi>
              </span>
            }
            back={{ href: '/account/orders', label: 'بازگشت به سفارش‌ها' }}
            aside={
              <span data-testid="order-status">
                <StatusBadge status={order.status} />
              </span>
            }
            meta={[
              parts.length.toLocaleString('fa-IR') + ' فروشگاه',
              'ثبت ' + order.createdAt.toLocaleDateString('fa-IR'),
            ]}
            actions={
              <a href="/account/orders" className="hz-link hz-link--standalone hz-show-md" data-testid="back-to-orders">
                بازگشت به سفارش‌ها
              </a>
            }
          />
        </div>
      }
    >
      <div className="grid items-start gap-xl lg:grid-cols-12">
        <aside aria-label="وضعیت و اقدام" className="min-w-0 space-y-lg lg:col-span-4 lg:col-start-9 lg:row-start-1">
          <Card variant="compact">
            <SectionHeader size="sm" title="وضعیت و پرداخت" />
            <div className="mt-md space-y-md">
              <p className="text-body-sm" data-testid="order-total">
                مبلغ پرداخت: <b>{fa(order.grandTotalToman)} تومان</b>
                {order.shippingTotalToman > 0n ? ' (شامل ' + fa(order.shippingTotalToman) + ' تومان ارسال)' : ''}
              </p>
              {view.refundedToman > 0n ? (
                <p className="text-body-sm" data-testid="order-refunded">
                  بازگردانده‌شده: {fa(view.refundedToman)} تومان
                </p>
              ) : null}
              {pending ? (
                <>
                  <ActionOwner owner="USER" />
                  <Alert tone="warning" title="این سفارش هنوز پرداخت نشده است">
                    <p className="text-body-sm" data-testid="order-hold-note">
                      کالاها تا {order.holdsExpireAt.toLocaleString('fa-IR')} برای شما نگه داشته شده‌اند.
                    </p>
                  </Alert>
                  <OrderActionForm
                    action={retryOrderPaymentAction}
                    orderId={order.id}
                    labelFa={'پرداخت سفارش'}
                    testPrefix="order-pay"
                    tone="primary"
                  />
                  <OrderActionForm action={cancelOrderAction} orderId={order.id} labelFa="لغو سفارش" testPrefix="order-cancel" tone="ghost" />
                </>
              ) : null}
              {!pending && order.status !== 'CANCELLED' ? (
                <a href={'/account/orders/' + order.id + '/invoice'} className="hz-btn hz-btn--secondary hz-btn--block" data-testid="order-invoice">
                  <Icon name="filePdf" size="sm" />
                  دریافت فاکتور (PDF)
                </a>
              ) : null}
            </div>
          </Card>

          <Card variant="compact">
            <SectionHeader size="sm" title="نشانی تحویل" />
            <p className="mt-sm text-body-sm" data-testid="order-address">
              {order.recipientNameFa} — <bdi dir="ltr">{order.recipientPhone}</bdi>
              <br />
              {[order.provinceFa, order.cityFa].filter(Boolean).join('، ')} {order.addressFa}
              {order.postalCode ? ' — کد پستی ' + order.postalCode : ''}
            </p>
          </Card>

          <Card variant="compact">
            <SectionHeader size="sm" title="تاریخچه پرونده" />
            <div className="mt-md" data-testid="order-history">
              <CaseHistory entries={historyFromAudit(orderSteps, ORDER_STEP_FA, pending)} />
            </div>
          </Card>
        </aside>

        <div className="min-w-0 space-y-lg lg:col-span-8 lg:col-start-1 lg:row-start-1" data-testid="order-parts">
          <SectionHeader title="زیرسفارش هر فروشگاه" count={fa(parts.length)} />
          <div className={parts.length > 1 ? 'hz-suborders' : undefined}>
          {parts.map((part, index) => (
            <article key={part.subOrder.id} className="hz-card hz-suborder" aria-labelledby={'suborder-' + part.subOrder.id} data-testid={'order-part-' + part.subOrder.id}>
              <div className="hz-suborder__head">
                <div className="hz-suborder__shop">
                  <Icon name="storefront" size="md" />
                  <div className="hz-suborder__shop-text">
                    <h3 className="hz-suborder__name" id={'suborder-' + part.subOrder.id}>{part.sellerNameFa}</h3>
                    <span className="hz-suborder__sub" data-testid={'suborder-ref-' + part.subOrder.id}>
                      {'زیرسفارش ' + fa(index + 1) + ' از ' + fa(parts.length) + '، ' + (part.sellerCityFa ? part.sellerCityFa + '، ' : '')}
                      <bdi dir="ltr">{part.subOrder.reference}</bdi>
                    </span>
                  </div>
                </div>
                <span data-testid={'suborder-status-' + part.subOrder.id}>
                  <StatusBadge status={part.subOrder.status} />
                </span>
              </div>
              {/* DS SubOrderCard › track: five steps from payment to delivery; hidden once the order leaves that path (CMPB-063). */}
              {TRACK_STEP[part.subOrder.status] !== undefined ? (
                <div className="hz-suborder__track">
                  <ol className="hz-suborder__steps" aria-label={'مسیر ارسال: مرحله ' + fa(TRACK_STEP[part.subOrder.status]!) + ' از ۵'}>
                    {[1, 2, 3, 4, 5].map((step) => (
                      <li key={step} className={step <= TRACK_STEP[part.subOrder.status]! ? 'hz-suborder__step hz-suborder__step--done' : 'hz-suborder__step'} />
                    ))}
                  </ol>
                  <span className="hz-suborder__track-label">{TRACK_LABEL[TRACK_STEP[part.subOrder.status]!]}</span>
                </div>
              ) : null}
              {part.subOrder.statusReasonFa ? (
                <p className="text-caption" data-testid={'suborder-reason-' + part.subOrder.id}>
                  توضیح: {part.subOrder.statusReasonFa}
                </p>
              ) : null}
              {part.subOrder.trackingCode ? (
                <p className="text-caption" data-testid={'suborder-tracking-' + part.subOrder.id}>
                  کد رهگیری: <bdi dir="ltr">{part.subOrder.trackingCode}</bdi>
                </p>
              ) : null}

              <ul className="hz-suborder__items" data-testid={'suborder-items-' + part.subOrder.id}>
                {part.items.map((item) => (
                  <li key={item.id} className="hz-suborder__item">
                    <span className="hz-media hz-media--thumb">
                      {item.productId && part.imageOf.has(item.productId) ? (
                        <img src={'/media/' + part.imageOf.get(item.productId)} alt="" loading="lazy" width={56} height={56} />
                      ) : (
                        <span className="hz-media__empty">
                          <img src="/brand/logo/symbol.svg" alt="" />
                        </span>
                      )}
                    </span>
                    <span className="hz-suborder__item-text">
                      <span className="hz-suborder__item-name">{item.productNameFa}</span>
                      <span className="hz-suborder__item-meta">
                        {(item.variantLabelFa ? item.variantLabelFa + '، ' : '') + fa(item.quantity) + ' عدد'}
                      </span>
                    </span>
                    <span className="hz-suborder__item-amount">{fa(item.lineTotalToman)} تومان</span>
                  </li>
                ))}
              </ul>
              <dl className="hz-suborder__sum">
                <dt>جمع این فروشگاه</dt>
                <dd data-testid={'suborder-total-' + part.subOrder.id}>
                  {fa(part.subOrder.buyerTotalToman)} تومان
                  {part.subOrder.shippingWaived ? ' (ارسال رایگان)' : ''}
                </dd>
              </dl>

              <div className="hz-suborder__foot">
                {NEXT_OWNER[part.subOrder.status] ? (
                  <ActionOwner
                    {...NEXT_OWNER[part.subOrder.status]!}
                    deadline={part.subOrder.status === 'PAID' ? part.subOrder.acceptanceDueAt : null}
                  />
                ) : null}
                <SubOrderMoveForm action={moveAsBuyerAction} subOrderId={part.subOrder.id} moves={part.moves} testPrefix="buyer-move" />
              </div>

              {part.subOrder.status === 'DELIVERED' ? (
                <details className="hz-accordion__item" data-testid={'return-open-' + part.subOrder.id}>
                  <summary className="hz-link hz-link--standalone cursor-pointer">مرجوع کردن کالا</summary>
                  <div className="mt-sm">
                    <ReturnRequestForm
                      action={requestReturnAction}
                      subOrderId={part.subOrder.id}
                      items={part.items.map((item) => ({
                        id: item.id,
                        labelFa: item.productNameFa + (item.variantLabelFa ? ' — ' + item.variantLabelFa : ''),
                        remaining: item.quantity - item.returnedQuantity,
                        // The sentence frozen onto this line when it was bought,
                        // not whatever the policy says today (PROMPT-011).
                        blockedFa:
                          item.returnRuleCode === 'NOT_RETURNABLE'
                            ? (item.returnRuleReasonFa ?? RETURN_RULE_FA[item.returnRuleCode as ReturnRule])
                            : null,
                      }))}
                    />
                  </div>
                </details>
              ) : null}

              <details className="hz-accordion__item">
                <summary className="hz-link hz-link--standalone cursor-pointer text-text-secondary">سابقه این زیرسفارش</summary>
                <div className="mt-md" data-testid={'suborder-history-' + part.subOrder.id}>
                  <CaseHistory
                    label="سابقه این زیرسفارش"
                    entries={[...(historyOf.get(part.subOrder.id) ?? [])].reverse().map((event) => ({
                      id: event.id,
                      title: SUB_ORDER_STATUS_FA[event.toStatus as SubOrderStatus],
                      whenFa: whenFa(event.createdAt),
                      at: event.createdAt,
                      body: event.reasonFa ?? undefined,
                    }))}
                  />
                </div>
              </details>
            </article>
          ))}
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
