import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar, initialsOf } from './avatar.tsx';
import { StatusBadge } from './status.tsx';
import { Icon } from './icon.tsx';

/**
 * DS *Messaging* (P12): ConversationList and OfferCard. Server components; the
 * actions inside an OfferCard are passed in as children (forms are client).
 */

const timeFa = (value: Date) => new Intl.DateTimeFormat('fa-IR', { timeStyle: 'short', timeZone: 'Asia/Tehran' }).format(value);
const dayFa = (value: Date) => new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long', timeZone: 'Asia/Tehran' }).format(value);
const sameDay = (a: Date, b: Date) => dayFa(a) === dayFa(b) && Math.abs(a.getTime() - b.getTime()) < 86_400_000;

/** «۰۹:۳۲» today, «دیروز», else «۳ مهر» (DS ConversationList › time). */
export function conversationTimeFa(at: Date, now: Date = new Date()): string {
  if (sameDay(at, now)) return timeFa(at);
  if (sameDay(at, new Date(now.getTime() - 86_400_000))) return 'دیروز';
  return dayFa(at);
}

export interface ConversationItem {
  readonly id: string;
  readonly href: string;
  /** From 1024 the thread opens beside the list, at this address (KUSR-037). */
  readonly wideHref?: string;
  readonly name: string;
  /** The other person's photo, when they agreed to show it. */
  readonly avatarFileId?: string | null;
  readonly context: string;
  readonly last: string | null;
  readonly at: Date | null;
  readonly current?: boolean;
  /** A closed thread shows its final status instead of a counter. */
  readonly closedStatus?: string;
  readonly testId?: string;
}

function ConvoRow({ item }: { item: ConversationItem }) {
  return (
    <>
      <Avatar initial={initialsOf(item.name)} fileId={item.avatarFileId ?? null} />
      <span className="hz-convo__body">
        <span className="hz-convo__top">
          <span className="hz-convo__name">{item.name}</span>
          {item.at ? (
            <time className="hz-convo__time" dateTime={item.at.toISOString()}>
              {conversationTimeFa(item.at)}
            </time>
          ) : null}
        </span>
        <span className="hz-convo__context">{item.context}</span>
        <span className="hz-convo__bottom">
          <span className="hz-convo__last">
            <span>{item.last ?? 'هنوز پیامی نیست'}</span>
          </span>
          {item.closedStatus ? <StatusBadge status={item.closedStatus} size="sm" /> : null}
        </span>
      </span>
    </>
  );
}

export function ConversationList({
  items,
  title = 'گفتگوها',
  countFa,
  testId,
  children,
}: {
  items: readonly ConversationItem[];
  title?: string;
  countFa?: string;
  testId?: string;
  /** Extra content under an item (e.g. the seller's accept form), keyed by id. */
  children?: (item: ConversationItem) => ReactNode;
}) {
  return (
    <nav className="hz-convos" aria-label={title} data-testid={testId}>
      <div className="hz-convos__head">
        <h2 className="hz-convos__title">{title}</h2>
        {countFa ? <span className="hz-section-header__count">{countFa}</span> : null}
      </div>
      <ul className="hz-convos__list">
        {items.map((item) => (
          <li key={item.id} data-testid={item.testId}>
            <Link
              className={'hz-convo' + (item.closedStatus ? ' hz-convo--closed' : '') + (item.wideHref ? ' lg:hidden' : '')}
              href={item.href}
              aria-current={item.current && !item.wideHref ? 'true' : undefined}
            >
              <ConvoRow item={item} />
            </Link>
            {item.wideHref ? (
              <Link
                className={'hz-convo max-lg:hidden' + (item.closedStatus ? ' hz-convo--closed' : '')}
                href={item.wideHref}
                scroll={false}
                aria-current={item.current ? 'true' : undefined}
              >
                <ConvoRow item={item} />
              </Link>
            ) : null}
            {children ? children(item) : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * DS *OfferCard*: a price offer inside the thread — who offered, the amount
 * with its unit, the advert's price for comparison, its state, and (only while
 * it is open and the viewer may answer) the actions.
 */
export function OfferCard({
  amountFa,
  fromFa,
  listPriceFa,
  status,
  note,
  actions,
  testId,
}: {
  amountFa: string;
  /** «خریدار» / «فروشنده» / «شما». */
  fromFa: string;
  listPriceFa?: string | null;
  /** Offer status (PROPOSED / ACCEPTED / DECLINED / WITHDRAWN / SUPERSEDED). */
  status?: string | null;
  note?: ReactNode;
  actions?: ReactNode;
  testId?: string;
}) {
  const settled = status === 'ACCEPTED' || status === 'DECLINED' || status === 'WITHDRAWN';
  return (
    <article
      className={['hz-offer', 'hz-msg__card', settled ? 'hz-offer--settled' : '', status === 'SUPERSEDED' ? 'hz-offer--superseded' : ''].join(' ').trim()}
      aria-label={'پیشنهاد قیمت ' + amountFa + ' تومان از ' + fromFa}
    >
      <div className="hz-offer__head">
        <span className="hz-offer__label">{'پیشنهاد قیمت از ' + fromFa}</span>
        {status && status !== 'PROPOSED' ? <StatusBadge status={status} size="sm" /> : null}
      </div>
      <div className="hz-offer__amount" data-testid={testId}>
        <span className="hz-offer__value">{amountFa}</span>
        <span className="hz-offer__unit">تومان</span>
      </div>
      {listPriceFa ? (
        <p className="hz-offer__compare">
          قیمت آگهی: <b>{listPriceFa}</b>
        </p>
      ) : null}
      {note}
      {actions ? <div className="hz-offer__actions">{actions}</div> : null}
    </article>
  );
}

/** DS *MessageComposer* «closed»: the reason first, then the same row with every control disabled (KUSR-040, CMPB-114). */
export function ClosedComposer({ children }: { children: ReactNode }) {
  return (
    <div className="hz-composer mt-md" role="group" aria-label="نوشتن پیام">
      <p className="hz-composer__closed" data-testid="composer-closed">
        <Icon name="lockSimple" size="sm" />
        <span>
          <b>این گفتگو بسته شده است.</b> {children}
        </span>
      </p>
      <div className="hz-composer__row">
        <button type="button" className="hz-icon-btn" disabled aria-label="پیوست تصویر یا سند">
          <Icon name="paperclip" size="md" />
        </button>
        <div className="hz-composer__field">
          <textarea className="hz-composer__input" rows={1} disabled placeholder="ارسال پیام ممکن نیست" aria-label="پیام" />
        </div>
        <button type="button" className="hz-composer__send" disabled aria-label="ارسال پیام">
          <Icon name="paperPlaneRight" size="md" mirror />
        </button>
      </div>
    </div>
  );
}
