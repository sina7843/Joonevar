import { FocusHeading } from './focus-on-mount.tsx';
import { RefreshWhilePending } from './refresh-while-pending.tsx';
import type { ReactNode } from 'react';
import { currentActor } from '../authz/request-actor.ts';
import { attemptFacts } from '../billing/receipts.ts';
import { db } from '../db/client.ts';
import { formatTomanFa } from '../domain/money.ts';
import { ButtonLink } from './button.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';
import { ActionOwner, Identifier, StatusBadge } from './status.tsx';
import { KeyValueList, type KeyValueRow } from './key-value.tsx';

/**
 * PaymentResult — DS *PaymentResult* (`.hz-pay-result`, P08 return page): one
 * centred card rendering only what the server's verification found. The page
 * is never a receipt; `UNKNOWN` is a return the server could not match to any
 * payment (no badge — there is no payment status to show). Its heading is the
 * page's h1 and takes the focus; the page header above is plain text (CMPB-050).
 */
const WHEN = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Tehran' });

export type PaymentResultState = 'PAID' | 'FAILED' | 'CANCELLED' | 'PENDING' | 'UNKNOWN';

const HEAD: Record<PaymentResultState, { icon: IconName; tone: string }> = {
  PAID: { icon: 'checkCircle', tone: 'hz-state--success' },
  FAILED: { icon: 'xCircle', tone: 'hz-state--error' },
  CANCELLED: { icon: 'xCircle', tone: '' },
  PENDING: { icon: 'hourglassMedium', tone: 'hz-state--waiting' },
  UNKNOWN: { icon: 'warningCircle', tone: 'hz-state--warning' },
};

export async function PaymentResult({
  state,
  title,
  children,
  facts = [],
  next,
  actions,
  paymentId,
  retryHref,
  testId,
}: {
  state: PaymentResultState;
  /** The HZP- reference of the verified attempt, shown with copy (CMPB-049); ignored for UNKNOWN. */
  paymentId?: string | null;
  /** The page that carries the pay form; offered as «پرداخت دوباره <مبلغ>» when nothing was paid (RTU-006). */
  retryHref?: string;
  title: string;
  /** One sentence from the server outcome. */
  children?: ReactNode;
  facts?: readonly KeyValueRow[];
  /** «قدم بعد» lines on success. */
  next?: readonly string[];
  actions?: ReactNode;
  testId?: string;
}) {
  const head = HEAD[state];
  // Amount and time come from the stored attempt, and only to the account that made it.
  const actor = paymentId && state !== 'UNKNOWN' ? await currentActor(db()) : null;
  const paid = actor && paymentId ? await attemptFacts(db(), actor.accountId, paymentId) : null;
  const amount = paid ? formatTomanFa({ configured: true, toman: paid.toman }) : null;
  if (state === 'PENDING') {
    title = 'پرداخت در حال تأیید است';
    children = 'پاسخ درگاه هنوز روشن نیست. دوباره پرداخت نکنید؛ این صفحه خودش وضعیت را دوباره می‌پرسد.';
  }
  return (
    <section className="hz-card hz-pay-result" aria-labelledby="pay-result-title" data-testid={testId}>
      <div className={['hz-state', head.tone].join(' ').trim()} role={state === 'PAID' ? 'status' : 'alert'}>
        <div className="hz-state__icon">
          <Icon name={head.icon} size="lg" />
        </div>
        {state === 'UNKNOWN' ? null : <StatusBadge status={state} />}
        <FocusHeading as="h1" className="hz-state__title" id="pay-result-title">
          {title}
        </FocusHeading>
        {children ? <div className="hz-state__body">{children}</div> : null}
      </div>
      {facts.length > 0 || (paymentId && state !== 'UNKNOWN') ? (
        <KeyValueList
          rows={[
            ...(paymentId && state !== 'UNKNOWN'
              ? [{ key: 'شناسه پرداخت', testId: 'payment-id', value: <Identifier value={paymentId} copy /> }]
              : []),
            ...facts,
            ...(paid && amount
              ? [
                  { key: 'مبلغ', testId: 'payment-amount', value: amount },
                  { key: 'زمان', testId: 'payment-time', value: <time dateTime={paid.at.toISOString()}>{WHEN.format(paid.at)}</time> },
                ]
              : []),
          ]}
        />
      ) : null}
      {state === 'PAID' ? null : state === 'PENDING' ? <ActionOwner owner="SYSTEM" /> : <ActionOwner owner="USER" />}
      {state === 'PENDING' ? <RefreshWhilePending /> : null}
      <p className="hz-pay-result__notice">
        <Icon name="info" size="sm" />
        <span>
          {state === 'PAID'
            ? 'این صفحه رسید پرداخت نیست؛ وضعیت فقط بر اساس تأیید سرور همزیست اعلام می‌شود و سابقه آن در «پرداخت‌ها» می‌ماند.'
            : 'وضعیت پرداخت فقط بر اساس تأیید سرور اعلام می‌شود؛ رسیدن به این صفحه به‌تنهایی سند پرداخت نیست.'}
        </span>
      </p>
      {next && next.length > 0 ? (
        <div className="hz-pay-result__next">
          <p className="hz-pay-result__next-title">قدم بعد</p>
          <ul className="hz-pay-result__next-list">
            {next.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {actions || retryHref ? (
        <div className="hz-pay-result__actions">
          {retryHref && (state === 'FAILED' || state === 'CANCELLED') ? (
            <ButtonLink href={retryHref} block data-testid="pay-again">
              {amount ? 'پرداخت دوباره ' + amount : 'پرداخت دوباره'}
            </ButtonLink>
          ) : null}
          {actions}
        </div>
      ) : null}
    </section>
  );
}
