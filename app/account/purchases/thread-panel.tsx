import Link from 'next/link';
import type { ReactNode } from 'react';
import { Alert } from '../../../src/ui/alert.tsx';
import { OfferCard } from '../../../src/ui/conversation.tsx';
import { Icon } from '../../../src/ui/icon.tsx';
import { ActionOwner, type ActionOwnerKind } from '../../../src/ui/status.tsx';
import { CONTACT_BLOCKED_FA, canRespondToOffer, type OfferParty } from '../../../src/marketplace/inquiry-model.ts';
import type { ThreadView } from '../../../src/marketplace/inquiries.ts';
import { MessageForm } from './forms.tsx';

const dayFa = (value: Date) => new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' }).format(value);
const timeFa = (value: Date) => new Intl.DateTimeFormat('fa-IR', { timeStyle: 'short', timeZone: 'Asia/Tehran' }).format(value);
const moneyFa = (value: bigint | null) => (value === null ? '—' : value.toLocaleString('fa-IR'));

/** Whose move the deal is, read only from the server's status (no new rule). */
export function dealOwner({ role, inquiry, liveOffer }: ThreadView): ActionOwnerKind | null {
  if (role === 'MODERATOR') return null;
  if (inquiry.status === 'ACCEPTED') return role === 'BUYER' ? 'USER' : 'COUNTERPARTY';
  if (inquiry.status !== 'OPEN') return null;
  if (role === 'SELLER' && inquiry.finalPriceLockedAt !== null) return 'USER';
  return liveOffer !== null && canRespondToOffer(liveOffer.party as OfferParty, role) ? 'USER' : 'COUNTERPARTY';
}

/**
 * The transcript with its composer — K17. The deal page shows it beside the
 * status card; the advert's request list shows it beside the ConversationList
 * (KUSR-037). Append-only: a redaction is recorded beside the text.
 */
export function ThreadPanel({
  thread,
  owner,
  className = '',
  aside,
}: {
  thread: ThreadView;
  owner: ActionOwnerKind | null;
  className?: string;
  /** At the end of the head, e.g. the link to the whole deal. */
  aside?: ReactNode;
}) {
  const { inquiry, role } = thread;
  // Day separators for the transcript (Jalali), oldest first as the server sends them.
  let lastDay = '';
  return (
    <section
      aria-labelledby="thread-title"
      className={'hz-card hz-card--flush min-w-0 lg:overflow-hidden ' + className}
    >
      <div className="flex flex-wrap items-center justify-between gap-sm border-b border-border-default bg-bg-subtle p-lg">
        <div className="min-w-0">
          <h2 id="thread-title" className="hz-card__title">
            گفت‌وگو
          </h2>
          <p className="text-caption text-text-secondary">{(role === 'BUYER' ? 'با فروشنده' : 'با خریدار') + ' · درباره ' + thread.listingTitleFa}</p>
        </div>
        {owner ? <ActionOwner owner={owner} /> : null}
        {aside}
      </div>

      {thread.blockedByFa ? (
        <div className="px-lg pt-lg" data-testid="thread-blocked">
          <Alert tone="warning" title="این گفت‌وگو بسته شده است">
            {thread.blockedByFa} آنچه گفته شده حذف نمی‌شود و برای بررسی گزارش‌ها در دسترس ناظر است.
          </Alert>
        </div>
      ) : null}

      <div className="hz-thread p-lg">
        <div className="hz-msg hz-msg--system">
          <span className="hz-msg__system">
            <Icon name="info" size="xs" />
            {CONTACT_BLOCKED_FA}
          </span>
        </div>
        <ul
          className="hz-thread"
          role="log"
          aria-label={'گفتگو ' + (role === 'BUYER' ? 'با فروشنده' : 'با خریدار') + ' درباره ' + thread.listingTitleFa}
          data-testid="thread-messages"
        >
          {thread.messages.length === 0 ? (
            <li className="hz-msg hz-msg--system">
              <span className="hz-msg__system">هنوز پیامی نیست. اولین پیام را بنویسید.</span>
            </li>
          ) : null}
          {thread.messages.map((message, index) => {
            const day = dayFa(message.createdAt);
            const newDay = day !== lastDay;
            lastDay = day;
            // The sender is said once per run of messages, not on every bubble (CMPB-111).
            const previous = thread.messages[index - 1];
            const continued = !newDay && previous !== undefined && previous.mine === message.mine;
            return [
              newDay ? (
                <li key={message.id + '-day'} className="hz-thread__day" role="separator">
                  {day}
                </li>
              ) : null,
              <li
                key={message.id}
                className={
                  message.kind === 'SYSTEM' || message.kind === 'HANDOVER'
                    ? 'hz-msg hz-msg--system'
                    : ['hz-msg', message.mine ? 'hz-msg--mine' : '', continued ? 'hz-msg--cont' : ''].join(' ').trim()
                }
                data-testid={'message-' + message.id}
              >
                <span className="hz-visually-hidden">{(message.mine ? 'شما' : 'طرف مقابل') + ': '}</span>
                {message.hiddenReasonFa ? (
                  <div className="hz-msg__bubble">
                    <p className="hz-msg__text text-text-secondary" data-testid="message-hidden">
                      این پیام با تصمیم ناظر نمایش داده نمی‌شود: {message.hiddenReasonFa}
                    </p>
                  </div>
                ) : message.offerAmountToman !== null ? (
                  <>
                    <OfferCard
                      amountFa={moneyFa(message.offerAmountToman)}
                      fromFa={message.mine ? 'شما' : message.offerParty === 'BUYER' ? 'خریدار' : 'فروشنده'}
                      listPriceFa={thread.listPriceToman !== null ? moneyFa(thread.listPriceToman) + ' تومان' : null}
                      // CMPB-042: an offer's REJECTED is the dictionary's DECLINED.
                      status={message.offerStatus === 'REJECTED' ? 'DECLINED' : message.offerStatus}
                      testId="message-offer"
                      note={message.bodyFa ? <p className="hz-msg__text">{message.bodyFa}</p> : null}
                    />
                    <div className="hz-msg__meta">
                      <time dateTime={message.createdAt.toISOString()}>{timeFa(message.createdAt)}</time>
                    </div>
                  </>
                ) : message.kind === 'SYSTEM' || message.kind === 'HANDOVER' ? (
                  // DS MessageBubble SYSTEM / HANDOVER: a centred line, not a speech bubble (CMPB-112).
                  <span className="hz-msg__system">
                    <Icon name={message.kind === 'HANDOVER' ? 'handshake' : 'info'} size="xs" />
                    {message.bodyFa}
                  </span>
                ) : (
                  <div className="hz-msg__bubble">
                    {message.bodyFa ? <p className="hz-msg__text">{message.bodyFa}</p> : null}
                    {message.fileId && message.kind === 'IMAGE' ? (
                      <a href={'/api/files/' + message.fileId} className="block" aria-label="باز کردن تصویر پیوست">
                        {/* eslint-disable-next-line @next/next/no-img-element -- a private file streamed by the authorised route */}
                        <img src={'/api/files/' + message.fileId} alt="تصویر پیوست پیام" className="max-h-60 rounded-md" loading="lazy" />
                      </a>
                    ) : message.fileId ? (
                      <div className="hz-msg__file">
                        <span className="hz-msg__file-icon" aria-hidden="true">
                          <Icon name={message.kind === 'DOCUMENT' ? 'filePdf' : 'paperclip'} size="md" />
                        </span>
                        <span className="hz-msg__file-body">
                          <span className="hz-msg__file-name">{message.kind === 'DOCUMENT' ? 'سند پیوست' : 'پیوست'}</span>
                          <span className="hz-msg__file-meta">PDF</span>
                        </span>
                        <Link href={'/api/files/' + message.fileId} className="hz-icon-btn" aria-label="مشاهده پیوست">
                          <Icon name="downloadSimple" size="sm" />
                        </Link>
                      </div>
                    ) : null}
                    {message.redactedNoteFa ? (
                      <p className="text-caption text-text-secondary" data-testid="message-redacted">
                        {message.redactedNoteFa}
                      </p>
                    ) : null}
                    <div className="hz-msg__meta">
                      <time dateTime={message.createdAt.toISOString()}>{timeFa(message.createdAt)}</time>
                    </div>
                  </div>
                )}
              </li>,
            ];
          })}
        </ul>
      </div>

      <div className="max-lg:sticky max-lg:bottom-0 max-lg:z-10">
        {thread.writable ? (
          <MessageForm inquiryId={inquiry.id} />
        ) : (
          // DS MessageComposer «closed»: the reason first, then the same row with every control disabled (KUSR-040).
          <div className="hz-composer" aria-label="نوشتن پیام">
            <p className="hz-composer__closed" data-testid="composer-closed">
              <Icon name="lockSimple" size="sm" />
              <span>
                <b>این گفتگو بسته شده است.</b> آنچه گفته شده در همین صفحه می‌ماند.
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
        )}
      </div>
    </section>
  );
}
