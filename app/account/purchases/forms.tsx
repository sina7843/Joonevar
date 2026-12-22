'use client';

import { OtpField } from '../../../src/ui/otp-field.tsx';
import { ConfirmAction, Overlay } from '../../../src/ui/overlay.tsx';
import { MB, PURPOSE_RULES } from '../../../src/files/signature.ts';
import { useActionState, useEffect, useState } from 'react';
import { MoneyField } from '../../../src/ui/money-field.tsx';
import { ActionRow, Button, ButtonLink, StickyActionBar } from '../../../src/ui/button.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { Card } from '../../../src/ui/card.tsx';
import { Icon } from '../../../src/ui/icon.tsx';
import { ActionOwner } from '../../../src/ui/status.tsx';
import { FileField, SelectField, TextAreaField, TextField } from '../../../src/ui/field.tsx';
import { REASON_FA, REPORT_REASONS } from '../../../src/moderation/model.ts';
import { DELIVERY_METHODS, DELIVERY_METHOD_FA } from '../../../src/marketplace/listing-model.ts';
import { SectionHeader } from '../../../src/ui/section-header.tsx';
import {
  canGiveReason,
  CANCELLATION_REASONS,
  CANCELLATION_REASON_FA,
  DISPUTE_SCOPES,
  DISPUTE_SCOPE_FA,
  OUT_OF_SCOPE_FA,
} from '../../../src/marketplace/cancellation-model.ts';
import {
  acceptInquiryAction,
  addDisputeEvidenceAction,
  cancelDealAction,
  confirmHandoverAction,
  endHandoverAction,
  enterHandoverCodeAction,
  issueHandoverCodeAction,
  openDisputeAction,
  scheduleHandoverAction,
  withdrawDisputeAction,
  blockThreadAction,
  closeInquiryAction,
  createInquiryAction,
  payDepositAction,
  postMessageAction,
  proposeHandoverAction,
  proposeOfferAction,
  reportMessageAction,
  respondToHandoverAction,
  respondToOfferAction,
  withdrawOfferAction,
  type InquiryFormState,
} from './actions.ts';

const EMPTY: InquiryFormState = {};

function Result({ state }: { state: InquiryFormState }) {
  if (!state.message) return null;
  return <Alert tone={state.ok ? 'success' : 'error'} title={state.message} />;
}

/**
 * Ask to buy — the form on a public advert.
 *
 * A negotiable advert may be opened with a first offer; an exact-price one
 * takes the price from the advert, so there is nothing to type.
 */
/**
 * K6's one action (KPUB-027): «پیام به فروشنده». A visitor is sent to sign in
 * and back to the advert; a signed-in reader gets the request form in an
 * overlay. `compact` is the phone bar's copy of the same action.
 */
export function MessageSeller({ listingId, loginHref, compact = false }: { listingId: string; loginHref: string | null; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const testId = compact ? undefined : 'message-seller';
  if (loginHref)
    return (
      <ButtonLink href={loginHref} size="lg" block={!compact} iconStart="chatCircle" data-testid={testId}>
        پیام به فروشنده
      </ButtonLink>
    );
  return (
    <>
      <Button size="lg" block={!compact} iconStart="chatCircle" aria-haspopup="dialog" onClick={() => setOpen(true)} data-testid={testId}>
        پیام به فروشنده
      </Button>
      <Overlay open={open} onClose={() => setOpen(false)} title="پیام به فروشنده" subtitle="گفت‌وگو و پیشنهاد قیمت در همزیست ثبت می‌شود." testId="message-seller-dialog">
        <AskToBuyForm listingId={listingId} />
      </Overlay>
    </>
  );
}

function AskToBuyForm({ listingId }: { listingId: string }) {
  const [state, submit, pending] = useActionState(createInquiryAction, EMPTY);
  return (
      <form action={submit} className="space-y-md" data-testid="ask-to-buy">
        <input type="hidden" name="listingId" value={listingId} />
        <Result state={state} />
        <TextAreaField
          label="پیام شما به فروشنده"
          name="message"
          rows={3}
          hint="تا پیش از پرداخت بیعانه، شماره تماس و شماره کارت در گفت‌وگو رد و بدل نمی‌شود."
          data-testid="inquiry-message"
        />
        <MoneyField
          label="پیشنهاد قیمت شما"
          name="offerToman"
          hint="اختیاری. بدون پیشنهاد، درخواست با همان مبلغ آگهی ثبت می‌شود."
          testId="inquiry-offer"
        />
        <Button type="submit" disabled={pending} data-testid="ask-to-buy-submit" loading={pending} loadingLabel="در حال ثبت…">
          ثبت درخواست خرید
        </Button>
      </form>
  );
}

export function OfferForm({ inquiryId }: { inquiryId: string }) {
  const [state, submit, pending] = useActionState(proposeOfferAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="offer-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <MoneyField label="پیشنهاد قیمت" name="amountToman" required testId="offer-amount" />
      <Button type="submit" tone="secondary" disabled={pending} data-testid="offer-submit" loading={pending} loadingLabel="در حال ثبت…">
        ثبت پیشنهاد
      </Button>
    </form>
  );
}

/** The author of the live offer may take it back until it is answered (DS *OfferCard*, CMPB-043). */
export function WithdrawOfferForm({ inquiryId, offerId }: { inquiryId: string; offerId: string }) {
  const [state, submit, pending] = useActionState(withdrawOfferAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="offer-withdraw-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="offerId" value={offerId} />
      <Result state={state} />
      <Button type="submit" tone="ghost" disabled={pending} data-testid="offer-withdraw" loading={pending} loadingLabel="در حال ثبت…">
        پس گرفتن پیشنهاد
      </Button>
    </form>
  );
}

/**
 * DS *OfferCard* actions: «پذیرش پیشنهاد» / «رد پیشنهاد». Rejecting is final
 * for this offer, so it asks once more in place before it is sent (CMPB-043).
 */
export function OfferAnswerForm({ inquiryId, offerId }: { inquiryId: string; offerId: string }) {
  const [state, submit, pending] = useActionState(respondToOfferAction, EMPTY);
  const [confirming, setConfirming] = useState(false);
  return (
    <form action={submit} className="space-y-sm" data-testid="offer-answer" aria-busy={pending || undefined}>
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="offerId" value={offerId} />
      <Result state={state} />
      {confirming ? (
        <div className="space-y-sm" role="group" aria-label="تأیید رد پیشنهاد">
          <p className="text-body-sm">این پیشنهاد رد می‌شود و دیگر قابل پذیرش نیست. طرف مقابل می‌تواند پیشنهاد تازه بدهد.</p>
          <ActionRow
            primary={
              <Button type="submit" name="answer" value="REJECT" tone="destructive" disabled={pending} data-testid="offer-reject-confirm" loading={pending} loadingLabel="در حال ثبت…">
                رد پیشنهاد
              </Button>
            }
            secondary={
              <Button type="button" tone="secondary" disabled={pending} onClick={() => setConfirming(false)}>
                انصراف
              </Button>
            }
          />
        </div>
      ) : (
        <ActionRow
          primary={
            <Button type="submit" name="answer" value="ACCEPT" disabled={pending} data-testid="offer-accept" loading={pending} loadingLabel="در حال ثبت…">
              پذیرش پیشنهاد
            </Button>
          }
          secondary={
            <Button type="button" tone="secondary" disabled={pending} onClick={() => setConfirming(true)} data-testid="offer-reject">
              رد پیشنهاد
            </Button>
          }
        />
      )}
    </form>
  );
}

export function AcceptInquiryForm({
  inquiryId,
  listingId,
  version,
}: {
  inquiryId: string;
  listingId: string;
  version: number;
}) {
  const [state, submit, pending] = useActionState(acceptInquiryAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid={'accept-inquiry-' + inquiryId}>
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="version" value={version} />
      <Result state={state} />
      <Button type="submit" disabled={pending} data-testid={'accept-inquiry-button-' + inquiryId} loading={pending} loadingLabel="در حال ثبت…">
        پذیرش این خریدار
      </Button>
    </form>
  );
}

export function CloseInquiryForm({
  inquiryId,
  listingId,
  version,
  to,
  label,
}: {
  inquiryId: string;
  listingId: string;
  version: number;
  to: 'DECLINED' | 'WITHDRAWN';
  label: string;
}) {
  const [state, submit, pending] = useActionState(closeInquiryAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid={'close-inquiry-' + to.toLowerCase()}>
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="to" value={to} />
      <Result state={state} />
      <TextField label="دلیل (اختیاری)" name="reason" data-testid={'close-reason-' + to.toLowerCase()} />
      <Button type="submit" tone="secondary" disabled={pending} data-testid={'close-inquiry-button-' + to.toLowerCase()}>
        {pending ? 'در حال ثبت…' : label}
      </Button>
    </form>
  );
}

/** The deposit. The amount is read on the server; this form carries no figure. */
export function PayDepositForm({ inquiryId, amountFa }: { inquiryId: string; amountFa: string }) {
  const [state, submit, pending] = useActionState(payDepositAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="pay-deposit">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <p className="text-caption text-text-secondary">به درگاه بانک منتقل می‌شوید. پس از پرداخت به همزیست برمی‌گردید.</p>
      <StickyActionBar label="پرداخت" context="بیعانه" total={amountFa + ' تومان'}>
        <Button
          type="submit"
          size="lg"
          iconStart="lockSimple"
          loading={pending}
          loadingLabel="در حال انتقال به درگاه…"
          disabled={pending}
          data-testid="pay-deposit-button"
        >
          {'پرداخت بیعانه ' + amountFa + ' تومان'}
        </Button>
      </StickyActionBar>
    </form>
  );
}

/**
 * The thread's composer — DS *MessageComposer* (hz-composer, K17): attach,
 * text, send. One image or PDF per message; the server checks the file.
 */
export function MessageForm({ inquiryId }: { inquiryId: string }) {
  const [state, submit, pending] = useActionState(postMessageAction, EMPTY);
  const [fileName, setFileName] = useState<string | null>(null);
  // Nothing to send = the send button stays disabled (CMPB-113).
  const [text, setText] = useState('');
  const empty = text.trim() === '' && fileName === null;
  useEffect(() => {
    // A sent message clears the composer (the form reset does not clear a controlled field).
    if (state.ok) {
      setText('');
      setFileName(null);
    }
  }, [state]);
  return (
    <form action={submit} className="hz-composer" data-testid="message-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      {fileName ? (
        <div className="hz-composer__attachments">
          <span className="hz-attach-chip pe-sm">
            <Icon name="paperclip" size="sm" />
            <span className="hz-attach-chip__name">{fileName}</span>
          </span>
        </div>
      ) : null}
      <div className="hz-composer__row">
        <label className="hz-icon-btn cursor-pointer" aria-label="پیوست (تصویر یا PDF)">
          <Icon name="paperclip" size="md" />
          <input
            type="file"
            name="attachment"
            accept="image/jpeg,image/png,application/pdf"
            className="hz-visually-hidden"
            aria-label="پیوست تصویر یا سند"
            onChange={(event) => setFileName(event.target.files?.[0]?.name ?? null)}
            data-testid="message-attachment"
          />
        </label>
        <div className="hz-composer__field">
          <label htmlFor="message-body" className="hz-visually-hidden">
            پیام تازه
          </label>
          <textarea
            id="message-body"
            name="body"
            rows={1}
            className="hz-composer__input"
            placeholder="پیام خود را بنویسید"
            value={text}
            onChange={(event) => setText(event.target.value)}
            data-testid="message-body"
          />
        </div>
        <button
          type="submit"
          className="hz-composer__send"
          disabled={pending || empty}
          aria-busy={pending || undefined}
          aria-label="ارسال پیام"
          data-testid="message-submit"
        >
          {pending ? <span className="hz-spinner" aria-hidden="true" /> : <Icon name="paperPlaneRight" size="md" mirror />}
        </button>
      </div>
      <div className="hz-composer__meta">
        {/* The limit is the file rule the server enforces, not a copy of it (CMPB-113). */}
        <span>{'فقط تصویر و PDF، حداکثر ' + (PURPOSE_RULES.INQUIRY_ATTACHMENT.maxBytes / MB).toLocaleString('fa-IR') + ' مگابایت'}</span>
      </div>
    </form>
  );
}

export function HandoverForm({ inquiryId }: { inquiryId: string }) {
  const [state, submit, pending] = useActionState(proposeHandoverAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="handover-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <SelectField
        label="روش تحویل"
        name="method"
        required
        options={DELIVERY_METHODS.map((value) => ({ value, label: DELIVERY_METHOD_FA[value] }))}
        data-testid="handover-method"
      />
      <TextField label="زمان پیشنهادی" name="proposedAt" type="datetime-local" required ltr data-testid="handover-at" />
      <TextField label="محل تحویل" name="place" data-testid="handover-place" />
      <Button type="submit" tone="secondary" disabled={pending} data-testid="handover-submit" loading={pending} loadingLabel="در حال ثبت…">
        پیشنهاد زمان و محل تحویل
      </Button>
    </form>
  );
}

export function HandoverAnswerForm({ inquiryId, proposalId }: { inquiryId: string; proposalId: string }) {
  const [state, submit, pending] = useActionState(respondToHandoverAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="handover-answer">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="proposalId" value={proposalId} />
      <Result state={state} />
      <ActionRow
        primary={
          <Button type="submit" name="answer" value="ACCEPT" disabled={pending} data-testid="handover-accept">
            پذیرش
          </Button>
        }
        secondary={
          <Button type="submit" name="answer" value="REJECT" tone="secondary" disabled={pending} data-testid="handover-reject">
            رد
          </Button>
        }
      />
    </form>
  );
}

export function BlockThreadForm({ inquiryId }: { inquiryId: string }) {
  const [state, submit, pending] = useActionState(blockThreadAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="block-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <TextField label="دلیل بستن گفت‌وگو" name="reason" required data-testid="block-reason" />
      <Button type="submit" tone="secondary" disabled={pending} data-testid="block-submit" loading={pending} loadingLabel="در حال ثبت…">
        بستن گفت‌وگو
      </Button>
    </form>
  );
}

export function ReportMessageForm({ inquiryId, messages }: { inquiryId: string; messages: readonly { id: string; label: string }[] }) {
  const [state, submit, pending] = useActionState(reportMessageAction, EMPTY);
  if (messages.length === 0) return null;
  return (
    <form action={submit} className="space-y-sm" data-testid="report-message-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <SelectField
        label="کدام پیام"
        name="messageId"
        required
        options={messages.map((message) => ({ value: message.id, label: message.label }))}
        data-testid="report-message-id"
      />
      <SelectField
        label="دلیل گزارش"
        name="reason"
        required
        options={REPORT_REASONS.map((value) => ({ value, label: REASON_FA[value] }))}
        data-testid="report-message-reason"
      />
      <TextAreaField label="توضیح" name="details" rows={2} data-testid="report-message-details" />
      <Button type="submit" tone="secondary" disabled={pending} data-testid="report-message-submit" loading={pending} loadingLabel="در حال ثبت…">
        گزارش پیام به ناظر
      </Button>
    </form>
  );
}

// ── after the deposit (PROMPT-006) ────────────────────────────────────────

/**
 * Cancel a reserved deal.
 *
 * The form carries a reason and, for the reasons that are claims, the account
 * of what happened. It never carries an amount: what the cancellation costs is
 * decided on the server from the policy frozen on this deal.
 */
export function CancelDealForm({ inquiryId, party }: { inquiryId: string; party: 'BUYER' | 'SELLER' }) {
  const [state, submit, pending] = useActionState(cancelDealAction, EMPTY);
  const reasons = CANCELLATION_REASONS.filter((reason) => canGiveReason(reason, party));
  return (
    <form id={"cancel-deal-" + inquiryId} action={submit} className="space-y-sm" data-testid="cancel-deal-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <SelectField
        label="دلیل لغو"
        name="reason"
        required
        options={reasons.map((value) => ({ value, label: CANCELLATION_REASON_FA[value] }))}
        data-testid="cancel-reason"
      />
      <TextAreaField
        label="شرح ماجرا"
        name="statement"
        rows={3}
        hint="برای دلیل‌هایی که ادعا درباره حیوان، آگهی یا جلسه تحویل‌اند، این شرح لازم است و داور بر اساس آن تصمیم می‌گیرد."
        data-testid="cancel-statement"
      />
      <ConfirmAction
        label="لغو معامله"
        title="این معامله لغو شود؟"
        consequence="معامله برای هر دو طرف بسته می‌شود و تکلیف بیعانه طبق قاعدهٔ همین معامله و دلیلی که انتخاب کردید روشن می‌شود. لغو برگشت‌پذیر نیست."
        confirmLabel="لغو معامله"
        formId={'cancel-deal-' + inquiryId}
        pending={pending}
        testId="cancel-deal-submit"
      />
    </form>
  );
}

export function OpenDisputeForm({ inquiryId }: { inquiryId: string }) {
  const [state, submit, pending] = useActionState(openDisputeAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="open-dispute-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <SelectField
        label="موضوع اختلاف"
        name="scope"
        required
        options={DISPUTE_SCOPES.map((value) => ({ value, label: DISPUTE_SCOPE_FA[value] }))}
        data-testid="dispute-scope"
      />
      <TextAreaField label="شرح ادعا" name="claim" rows={4} required data-testid="dispute-claim" />
      <p className="text-caption text-text-secondary" data-testid="dispute-scope-note">
        {OUT_OF_SCOPE_FA}
      </p>
      <Button type="submit" tone="secondary" disabled={pending} data-testid="open-dispute-submit" loading={pending} loadingLabel="در حال ثبت…">
        باز کردن پرونده اختلاف
      </Button>
    </form>
  );
}

export function DisputeEvidenceForm({ inquiryId, disputeId }: { inquiryId: string; disputeId: string }) {
  const [state, submit, pending] = useActionState(addDisputeEvidenceAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="dispute-evidence-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="disputeId" value={disputeId} />
      <Result state={state} />
      <TextAreaField label="توضیح" name="note" rows={2} data-testid="evidence-note" />
      <FileField
        label="مدرک (تصویر یا PDF)"
        name="evidence"
        accept="image/jpeg,image/png,application/pdf"
        maxBytes={10 * 1024 * 1024}
        testId="evidence-file"
      />
      <Button type="submit" tone="secondary" disabled={pending} data-testid="evidence-submit" loading={pending} loadingLabel="در حال افزودن…">
        افزودن مدرک
      </Button>
    </form>
  );
}

export function WithdrawDisputeForm({ inquiryId, disputeId }: { inquiryId: string; disputeId: string }) {
  const [state, submit, pending] = useActionState(withdrawDisputeAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="withdraw-dispute-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="disputeId" value={disputeId} />
      <Result state={state} />
      <TextField label="دلیل پس‌گرفتن" name="reason" required data-testid="withdraw-reason" />
      <Button type="submit" tone="secondary" disabled={pending} data-testid="withdraw-dispute-submit" loading={pending} loadingLabel="در حال ثبت…">
        پس‌گرفتن پرونده
      </Button>
    </form>
  );
}

// ── the handover (PROMPT-007) ─────────────────────────────────────────────

/**
 * Arrange the meeting.
 *
 * The method list is what this seller actually declared on the advert, so a
 * buyer cannot choose a way of handing over that was never offered.
 */
export function ScheduleHandoverForm({
  inquiryId,
  methods,
  locations,
}: {
  inquiryId: string;
  methods: readonly string[];
  locations: readonly { value: string; label: string }[];
}) {
  const [state, submit, pending] = useActionState(scheduleHandoverAction, EMPTY);
  const [method, setMethod] = useState(methods[0] ?? '');
  return (
    <form action={submit} className="space-y-sm" data-testid="schedule-handover-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      <SelectField
        label="روش تحویل"
        name="method"
        required
        defaultValue={methods[0]}
        onChange={(event) => setMethod(event.target.value)}
        options={methods.map((value) => ({
          value,
          label: DELIVERY_METHOD_FA[value as keyof typeof DELIVERY_METHOD_FA] ?? value,
        }))}
        data-testid="schedule-method"
      />
      {method === 'VET_CLINIC' ? (
        <>
          <SelectField
            label="مرکز دامپزشکی محل تحویل"
            name="vetLocationId"
            required
            options={locations}
            data-testid="schedule-location"
          />
          <p className="text-caption text-text-secondary" data-testid="schedule-location-note">
            انتخاب یک مرکز فقط محل قرار را مشخص می‌کند. این انتخاب به معنی معاینه، تأیید سلامت یا تأیید
            حیوان از سوی آن مرکز نیست.
          </p>
        </>
      ) : null}
      <TextField label="زمان تحویل" name="scheduledAt" type="datetime-local" required ltr data-testid="schedule-at" />
      <TextField label="نشانی یا توضیح محل" name="place" data-testid="schedule-place" />
      <Button type="submit" tone="secondary" disabled={pending} data-testid="schedule-handover-submit" loading={pending} loadingLabel="در حال ثبت…">
        ثبت زمان و محل تحویل
      </Button>
    </form>
  );
}

/** The buyer takes the code, reads it once, and says it at the handover. */
export function IssueHandoverCodeForm({ inquiryId }: { inquiryId: string }) {
  const [state, submit, pending] = useActionState(issueHandoverCodeAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="issue-code-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      {state.ok && state.code ? (
        // DS DeliveryCodeCard, buyer view (CMPA2-014): the code in its own box, Latin and LTR, with copy.
        <div className="hz-handover" data-testid="issued-code">
          <h3 className="hz-handover__title">
            <Icon name="key" size="sm" />
            کد تحویل
          </h3>
          <p className="hz-handover__lead">
            این کد را <b>فقط هنگام تحویل حضوری</b> و پس از دیدن حیوان به فروشنده بگویید.
          </p>
          <div className="hz-handover__code">
            <span className="hz-visually-hidden">کد تحویل:</span>
            <bdi className="hz-handover__digits" dir="ltr">
              {state.code}
            </bdi>
          </div>
          <p className="hz-handover__lead">{'تا ساعت ' + state.untilFa + ' معتبر است.'}</p>
          <ActionOwner owner="USER" />
        </div>
      ) : state.message ? (
        <div data-testid="issued-code">
          <Alert tone={state.ok ? 'success' : 'error'} title={state.message} />
        </div>
      ) : null}
      {state.ok && state.code ? null : (
        <Button type="submit" disabled={pending} data-testid="issue-code-submit" loading={pending} loadingLabel="در حال صدور…">
          گرفتن کد تحویل
        </Button>
      )}
      <p className="text-caption text-text-secondary">
        کد فقط همین یک بار نشان داده می‌شود و در اعلان یا تاریخچه ثبت نمی‌شود. آن را جز هنگام تحویل به
        کسی نگویید.
      </p>
    </form>
  );
}

export function EnterHandoverCodeForm({ inquiryId }: { inquiryId: string }) {
  const [state, submit, pending] = useActionState(enterHandoverCodeAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="enter-code-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <Result state={state} />
      {/* DS DeliveryCodeCard, seller view: six LTR boxes (OtpField). */}
      <div className="hz-otp-field">
        <p className="hz-field__label">کد تحویل خریدار</p>
        <OtpField name="code" label="کد تحویل خریدار" testId="handover-code" />
        <p className="hz-field__hint">کد شش‌رقمی را هنگام تحویل از خریدار بپرسید.</p>
      </div>
      <Button type="submit" disabled={pending} data-testid="enter-code-submit" loading={pending} loadingLabel="در حال بررسی…">
        ثبت کد تحویل
      </Button>
    </form>
  );
}

/** The buyer's own confirmation: the only thing that moves the ownership. */
export function ConfirmHandoverForm({
  inquiryId,
  version,
  statementFa,
}: {
  inquiryId: string;
  version: number;
  statementFa: string;
}) {
  const [state, submit, pending] = useActionState(confirmHandoverAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid="confirm-handover-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="version" value={version} />
      <Result state={state} />
      <pre
        className="hz-rail whitespace-pre-wrap rounded-lg border border-border-default bg-bg-subtle p-md text-body-sm"
        data-testid="handover-statement"
      >
        {statementFa}
      </pre>
      <Button type="submit" disabled={pending} data-testid="confirm-handover-submit" loading={pending} loadingLabel="در حال ثبت…">
        تأیید تحویل و انتقال مالکیت
      </Button>
    </form>
  );
}

export function EndHandoverForm({
  inquiryId,
  to,
  label,
}: {
  inquiryId: string;
  to: 'REFUSED' | 'CANCELLED';
  label: string;
}) {
  const [state, submit, pending] = useActionState(endHandoverAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid={'end-handover-' + to.toLowerCase()}>
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="to" value={to} />
      <Result state={state} />
      <TextField label="دلیل" name="reason" required data-testid={'end-handover-reason-' + to.toLowerCase()} />
      <Button type="submit" tone="secondary" disabled={pending} data-testid={'end-handover-submit-' + to.toLowerCase()}>
        {pending ? 'در حال ثبت…' : label}
      </Button>
    </form>
  );
}
