'use client';

import { MoneyField } from '../ui/money-field.tsx';
import { useActionState, type ReactNode } from 'react';
import { Button, StickyActionBar } from '../ui/button.tsx';
import { Icon } from '../ui/icon.tsx';
import { SectionHeader } from '../ui/section-header.tsx';
import { QuantityStepper } from '../ui/quantity-stepper.tsx';
import { Alert } from '../ui/alert.tsx';
import { announced } from '../ui/toast.tsx';
import { MobileField, SelectField, TextAreaField, TextField } from '../ui/field.tsx';
import { SUB_ORDER_STATUS_FA, type SubOrderStatus } from './order-model.ts';
import { SHIPPING_METHOD_KINDS, SHIPPING_METHOD_KIND_FA } from './fulfilment-model.ts';

interface FormState {
  readonly ok?: boolean;
  readonly message?: string;
}

type Action = (previous: FormState, form: FormData) => Promise<FormState>;

const EMPTY: FormState = {};

export function Result({ state, testId }: { state: FormState; testId: string }) {
  if (!state.message) return null;
  return (
    <div data-testid={testId}>
      <Alert tone={state.ok ? 'success' : 'error'} title={state.message} />
    </div>
  );
}

/** Change how many of one line is in the basket, or take it out entirely. */
export function CartLineForm({
  action,
  skuId,
  quantity,
  max,
}: {
  action: Action;
  skuId: string;
  quantity: number;
  max: number;
}) {
  // DS CartRow › QuantityStepper: each step is saved at once (no «به‌روزرسانی»
  // button). The buttons submit the next quantity themselves, so it works
  // without a client-side counter and the server stays the one source of truth.
  const [state, submit, pending] = useActionState(action, EMPTY);
  const limit = Math.max(max, quantity);
  return (
    <form action={submit} className="hz-qty-field" data-testid={'cart-line-form-' + skuId}>
      <input type="hidden" name="skuId" value={skuId} />
      <div className="hz-qty hz-qty--sm" role="group" aria-label="تعداد" aria-busy={pending || undefined} data-testid={'cart-quantity-' + skuId}>
        <button
          type="submit"
          name="quantity"
          value={quantity + 1}
          className="hz-icon-btn"
          aria-label="افزودن یکی"
          disabled={pending || quantity >= limit}
          data-testid={'cart-more-' + skuId}
        >
          <Icon name="plus" size="sm" />
        </button>
        <output className="hz-qty__count" aria-live="polite">
          {quantity.toLocaleString('fa-IR')}
        </output>
        <button
          type="submit"
          name="quantity"
          value={quantity - 1}
          className="hz-icon-btn"
          aria-label="کم کردن یکی"
          disabled={pending || quantity <= 1}
          data-testid={'cart-less-' + skuId}
        >
          <Icon name="minus" size="sm" />
        </button>
      </div>
      <Result state={state} testId={'cart-line-result-' + skuId} />
    </form>
  );
}

export function RemoveLineForm({ action, skuId }: { action: Action; skuId: string }) {
  const [state, submit, pending] = useActionState(action, EMPTY);
  return (
    <form action={submit} data-testid={'cart-remove-form-' + skuId}>
      <input type="hidden" name="skuId" value={skuId} />
      <input type="hidden" name="quantity" value="0" />
      <Button type="submit" tone="destructive-outline" disabled={pending} data-testid={'cart-remove-' + skuId}>
        حذف از سبد
      </Button>
      <Result state={state} testId={'cart-remove-result-' + skuId} />
    </form>
  );
}

/** Put one SKU in the basket from the product page. */
export function AddToCartForm({
  action,
  skuId,
  available,
  labelFa,
}: {
  action: Action;
  skuId: string;
  available: number;
  labelFa: string;
}) {
  const [state, submit, pending] = useActionState(action, EMPTY);
  if (available <= 0) {
    return (
      <p className="text-caption text-text-secondary" data-testid={'add-out-of-stock-' + skuId}>
        {labelFa} — ناموجود
      </p>
    );
  }
  return (
    <form action={submit} className="flex flex-wrap items-center gap-sm" data-testid={'add-to-cart-form-' + skuId}>
      <input type="hidden" name="skuId" value={skuId} />
      <QuantityStepper name="quantity" max={available} label={'تعداد، ' + labelFa} testId={'add-quantity-' + skuId} />
      <Button type="submit" disabled={pending} data-testid={'add-to-cart-' + skuId}>
        افزودن به سبد
      </Button>
      <Result state={state} testId={'add-to-cart-result-' + skuId} />
    </form>
  );
}

/**
 * Where the parcel goes, and the buyer's agreement to an exact figure.
 *
 * The amount is in the form so the server can compare it with what the basket
 * costs at that instant, not so it can be charged: what is charged is read
 * from the order row. A buyer agreed to a number, and if the number has moved
 * they are asked again rather than billed the new one.
 */
export function CheckoutForm({
  action,
  totalToman,
  defaults,
  blocked,
  chosenMethods,
  code,
  redeemPoints,
  totalKnown = true,
  children,
}: {
  action: Action;
  totalToman: bigint;
  /** False while a shop's shipping cost is not announced: no total is shown and payment stays shut. */
  totalKnown?: boolean;
  defaults: { provinceFa: string | null; cityFa: string | null; addressFa: string | null; postalCode: string | null };
  blocked: boolean;
  /** The delivery each shop's part was quoted under, carried so the server prices the same basket. */
  chosenMethods: Readonly<Record<string, string>>;
  /** The code and the points the basket was priced under (PROMPT-012). */
  code: string;
  redeemPoints: number;
  /** The money rows of the «خلاصه سفارش» card; the pay button follows them. */
  children: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, EMPTY);
  return (
    <form action={submit} className="space-y-lg" data-testid="checkout-form">
      <input type="hidden" name="confirmedTotal" value={totalToman.toString()} />
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="redeemPoints" value={String(redeemPoints)} />
      {Object.entries(chosenMethods).map(([sellerId, methodId]) => (
        <input key={sellerId} type="hidden" name={'method-' + sellerId} value={methodId} />
      ))}
      <section className="hz-card space-y-md" aria-labelledby="checkout-address-title">
        <SectionHeader id="checkout-address-title" title="نشانی تحویل" size="sm" />
        <TextField label="نام گیرنده" name="recipientName" required data-testid="checkout-name" />
        <MobileField label="شماره تماس گیرنده" name="recipientPhone" required testId="checkout-phone" />
        <TextField label="استان" name="province" defaultValue={defaults.provinceFa ?? ''} data-testid="checkout-province" />
        <TextField label="شهر" name="city" defaultValue={defaults.cityFa ?? ''} data-testid="checkout-city" />
        <TextAreaField
          label="نشانی تحویل"
          name="address"
          required
          rows={3}
          defaultValue={defaults.addressFa ?? ''}
          data-testid="checkout-address"
        />
        <TextField
          label="کد پستی"
          name="postalCode"
          ltr
          inputMode="numeric"
          defaultValue={defaults.postalCode ?? ''}
          data-testid="checkout-postal"
        />
        <TextAreaField label="توضیح برای فروشنده" name="note" rows={2} data-testid="checkout-note" />
      </section>
      {/* DS OrderSummary (CMPB-044): the money rows, the total, then the one pay button; on phones the button stays in view. */}
      <section className="hz-card hz-summary" aria-labelledby="cart-summary-title">
        <h2 className="hz-summary__title" id="cart-summary-title">
          خلاصه سفارش
        </h2>
        {children}
        <Result state={state} testId="checkout-result" />
        <StickyActionBar
          label="پرداخت سفارش"
          context="جمع سفارش"
          total={totalKnown ? totalToman.toLocaleString('fa-IR') + ' تومان' : 'تعیین‌نشده'}
          totalUnset={!totalKnown}
          note="به درگاه بانک منتقل می‌شوید. پس از پرداخت به همزیست برمی‌گردید."
        >
          <Button type="submit" size="lg" block disabled={pending || blocked || !totalKnown} loading={pending} loadingLabel="در حال انتقال به درگاه…" data-testid="checkout-submit">
            {totalKnown ? 'پرداخت ' + totalToman.toLocaleString('fa-IR') + ' تومان' : 'تأیید و پرداخت'}
          </Button>
        </StickyActionBar>
      </section>
    </form>
  );
}

/**
 * Move one sub-order.
 *
 * Only the moves this side may actually make from this status are offered, so
 * the screen and the rule behind it cannot drift apart: an option that is not
 * here is one the server would refuse anyway.
 */
export function SubOrderMoveForm({
  action,
  subOrderId,
  moves,
  testPrefix,
}: {
  action: Action;
  subOrderId: string;
  moves: readonly SubOrderStatus[];
  testPrefix: string;
}) {
  const [state, submit, pending] = useActionState(announced(action), EMPTY);
  if (moves.length === 0) return null;
  return (
    <form action={submit} className="space-y-sm" data-testid={testPrefix + '-form-' + subOrderId}>
      <input type="hidden" name="subOrderId" value={subOrderId} />
      <Result state={state} testId={testPrefix + '-result-' + subOrderId} />
      <SelectField
        label="اقدام"
        name="to"
        required
        options={moves.map((move) => ({ value: move, label: SUB_ORDER_STATUS_FA[move] }))}
        data-testid={testPrefix + '-select-' + subOrderId}
      />
      <TextField
        label="کد رهگیری مرسوله"
        name="tracking"
        ltr
        hint="فقط برای «ارسال‌شده» لازم است."
        data-testid={testPrefix + '-tracking-' + subOrderId}
      />
      <TextAreaField
        label="دلیل"
        name="reason"
        rows={2}
        hint="برای لغو، درخواست مرجوعی و اختلاف اجباری است و در سابقه زیرسفارش می‌ماند."
        data-testid={testPrefix + '-reason-' + subOrderId}
      />
      <Button type="submit" disabled={pending} data-testid={testPrefix + '-submit-' + subOrderId}>
        ثبت
      </Button>
    </form>
  );
}

export function OrderActionForm({
  action,
  orderId,
  labelFa,
  testPrefix,
  tone = 'secondary',
}: {
  action: Action;
  orderId: string;
  labelFa: string;
  testPrefix: string;
  tone?: 'primary' | 'secondary' | 'ghost';
}) {
  const [state, submit, pending] = useActionState(action, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid={testPrefix + '-form-' + orderId}>
      <input type="hidden" name="orderId" value={orderId} />
      <Result state={state} testId={testPrefix + '-result-' + orderId} />
      <Button type="submit" tone={tone} disabled={pending} data-testid={testPrefix + '-' + orderId}>
        {labelFa}
      </Button>
    </form>
  );
}

/**
 * One way this shop delivers, stated by the shop.
 *
 * Where it reaches, what it charges and how long it takes to prepare are
 * facts only that shop knows. The platform states a ceiling and nothing else,
 * so nothing here is filled in on the shop's behalf.
 */
export function ShippingMethodForm({
  action,
  sellerId,
  provinces,
  maxFeeFa,
}: {
  action: Action;
  sellerId: string;
  provinces: readonly { code: string; nameFa: string }[];
  maxFeeFa: string | null;
}) {
  const [state, submit, pending] = useActionState(action, EMPTY);
  return (
    <form action={submit} className="space-y-md" data-testid="method-form">
      <input type="hidden" name="sellerId" value={sellerId} />
      <Result state={state} testId="method-result" />
      <TextField label="نام روش ارسال" name="label" required data-testid="method-label" />
      <SelectField
        label="نوع"
        name="kind"
        required
        options={SHIPPING_METHOD_KINDS.map((kind) => ({ value: kind, label: SHIPPING_METHOD_KIND_FA[kind] }))}
        data-testid="method-kind"
      />
      <SelectField
        label="محدوده"
        name="coverage"
        required
        options={[
          { value: 'WHOLE_COUNTRY', label: 'سراسر کشور' },
          { value: 'PROVINCES', label: 'فقط استان‌های انتخاب‌شده' },
        ]}
        data-testid="method-coverage"
      />
      <fieldset className="space-y-2xs">
        <legend className="text-label-sm">استان‌های تحت پوشش</legend>
        <p className="text-caption text-text-secondary">
          فقط وقتی لازم است که محدوده را «استان‌های انتخاب‌شده» گذاشته باشید.
        </p>
        <div className="hz-rail flex flex-wrap gap-sm">
          {provinces.map((province) => (
            <label key={province.code} className="hz-check flex items-center gap-2xs text-caption">
              <input
                type="checkbox"
                name="provinces"
                value={province.code}
                data-testid={'method-province-' + province.code}
              />
              {province.nameFa}
            </label>
          ))}
        </div>
      </fieldset>
      <SelectField
        label="نحوه قیمت‌گذاری"
        name="pricing"
        required
        options={[
          { value: 'FIXED', label: 'مبلغ ثابت برای هر سفارش' },
          { value: 'WEIGHT_BASED', label: 'بر اساس وزن' },
        ]}
        data-testid="method-pricing"
      />
      <MoneyField label="هزینه پایه" name="baseFee" hint={'صفر یعنی رایگان.' + (maxFeeFa ? ' سقف مجاز: ' + maxFeeFa + ' تومان.' : '')} required testId="method-base-fee" />
      <MoneyField label="نرخ هر کیلوگرم" name="perKg" hint="فقط برای قیمت‌گذاری وزنی." testId="method-per-kg" />
      <TextField
        label="وزن شامل هزینه پایه (گرم)"
        name="includedGrams"
        ltr
        inputMode="numeric"
        hint="فقط برای قیمت‌گذاری وزنی. صفر هم پذیرفته است."
        data-testid="method-included-grams"
      />
      <MoneyField label="حد نصاب ارسال رایگان" name="freeThreshold" hint="خالی بگذارید اگر ارسال رایگان ندارید." testId="method-free-threshold" />
      <TextField
        label="مهلت آماده‌سازی (روز)"
        name="preparationDays"
        required
        ltr
        inputMode="numeric"
        hint="چند روز طول می‌کشد تا مرسوله از فروشگاه خارج شود. همین عدد به خریدار نشان داده می‌شود."
        data-testid="method-preparation-days"
      />
      <TextAreaField label="توضیح" name="note" rows={2} data-testid="method-note" />
      <Button type="submit" disabled={pending} data-testid="method-save">
        ثبت روش ارسال
      </Button>
    </form>
  );
}

/** The weight of one line, which only weight-based delivery needs. */
export function SkuWeightForm({
  action,
  sellerId,
  skuId,
  weightGrams,
}: {
  action: Action;
  sellerId: string;
  skuId: string;
  weightGrams: number | null;
}) {
  const [state, submit, pending] = useActionState(action, EMPTY);
  return (
    <form action={submit} className="flex flex-wrap items-end gap-sm" data-testid={'weight-form-' + skuId}>
      <input type="hidden" name="sellerId" value={sellerId} />
      <input type="hidden" name="skuId" value={skuId} />
      <TextField
        label="وزن (گرم)"
        name="weightGrams"
        ltr
        inputMode="numeric"
        defaultValue={weightGrams === null ? '' : String(weightGrams)}
        data-testid={'weight-value-' + skuId}
      />
      <Button type="submit" tone="secondary" disabled={pending} data-testid={'weight-save-' + skuId}>
        ثبت وزن
      </Button>
      <Result state={state} testId={'weight-result-' + skuId} />
    </form>
  );
}
