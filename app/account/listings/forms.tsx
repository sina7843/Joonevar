'use client';

import { useActionState, useState } from 'react';
import { MoneyField } from '../../../src/ui/money-field.tsx';
import { ActionRow, Button } from '../../../src/ui/button.tsx';
import { Icon } from '../../../src/ui/icon.tsx';
import { IconButton } from '../../../src/ui/icon-button.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { FileField, SelectField, TextAreaField, TextField } from '../../../src/ui/field.tsx';
import { MultiImageUploader } from '../../../src/ui/multi-image-uploader.tsx';
import { startPromotionAction } from '../../market/moderation-actions.ts';
import {
  attachListingMediaAction,
  createListingAction,
  moveListingAction,
  moveListingMediaAction,
  removeListingMediaAction,
  saveListingAction,
  type ListingFormState,
} from './actions.ts';
import {
  DELIVERY_METHODS,
  DELIVERY_METHOD_FA,
  NEUTER_FA,
  VACCINATION_FA,
  type DeliveryMethod,
  type Disclosure,
} from '../../../src/marketplace/listing-model.ts';

const EMPTY: ListingFormState = {};

export function StartListingForm({ animalId, label }: { animalId: string; label: string }) {
  const [state, submit, pending] = useActionState(createListingAction, EMPTY);
  return (
    <form action={submit} data-testid={'start-listing-' + animalId}>
      <input type="hidden" name="animalId" value={animalId} />
      {state.message ? <Alert tone="error" title={state.message} /> : null}
      <Button type="submit" tone="secondary" disabled={pending} data-testid={'start-listing-button-' + animalId}>
        {pending ? 'در حال ساخت…' : label}
      </Button>
    </form>
  );
}

export interface ListingFormValues {
  readonly listingId: string;
  readonly version: number;
  readonly priceMode: string | null;
  readonly priceToman: string;
  readonly descriptionFa: string;
  readonly reasonForSaleFa: string;
  readonly provinceCode: string;
  readonly cityId: string;
  readonly vaccinationStatus: string | null;
  readonly neuterStatus: string | null;
  readonly healthNoteFa: string;
  readonly deliveryMethods: readonly string[];
}

/**
 * The advert's own content.
 *
 * Everything the animal record already knows — date of birth, sex, breed,
 * identifiers, the current owner — is shown above this form and is not editable
 * here: changing it means correcting the animal, through the process that owns
 * that fact (§10).
 */
export function ListingContentForm({
  values,
  provinces,
  cities,
  disabled,
}: {
  values: ListingFormValues;
  provinces: readonly { code: string; nameFa: string }[];
  cities: readonly { id: string; provinceCode: string; nameFa: string }[];
  disabled: boolean;
}) {
  const [state, submit, pending] = useActionState(saveListingAction, EMPTY);
  const [province, setProvince] = useState(values.provinceCode);

  return (
    <form action={submit} className="space-y-lg" data-testid="listing-content-form">
      <input type="hidden" name="listingId" value={values.listingId} />
      <input type="hidden" name="version" value={values.version} />
      {state.message ? (
        <div data-testid="listing-save-result">
          <Alert tone={state.ok ? 'success' : 'error'} title={state.message} />
        </div>
      ) : null}

      {/* Decision 7g: every advert is an amount + «قابل مذاکره»; there is no price type to choose. */}
      <input type="hidden" name="priceMode" value="NEGOTIABLE" />
      <MoneyField
        label="مبلغ آگهی"
        name="priceToman"
        required
        defaultValue={values.priceToman}
        hint="قیمت آگهی همیشه قابل مذاکره است؛ خریدار می‌تواند پیشنهاد قیمت بدهد."
        disabled={disabled}
        testId="listing-price"
      />

      <TextAreaField
        label="توضیح آگهی"
        name="descriptionFa"
        rows={6}
        required
        defaultValue={values.descriptionFa}
        hint="آنچه خریدار باید بداند و در پرونده حیوان نیست."
        disabled={disabled}
        data-testid="listing-description"
      />

      <TextAreaField
        label="دلیل فروش"
        name="reasonForSaleFa"
        rows={2}
        required
        defaultValue={values.reasonForSaleFa}
        disabled={disabled}
        data-testid="listing-reason"
      />

      <div className="grid gap-lg md:grid-cols-2">
        <SelectField
          label="استان"
          name="provinceCode"
          required
          defaultValue={values.provinceCode}
          onChange={(event) => setProvince(event.target.value)}
          options={provinces.map((row) => ({ value: row.code, label: row.nameFa }))}
          disabled={disabled}
          data-testid="listing-province"
        />
        <SelectField
          label="شهر"
          name="cityId"
          required
          defaultValue={values.cityId}
          options={cities
            .filter((row) => row.provinceCode === province)
            .map((row) => ({ value: row.id, label: row.nameFa }))}
          disabled={disabled}
          data-testid="listing-city"
        />
      </div>

      <fieldset className="hz-fieldset gap-md border-t border-border-subtle pt-lg">
        <legend className="hz-field__label">اظهارات فروشنده</legend>
        <p className="text-caption text-text-secondary">
          همزیست سابقه واکسیناسیون و عقیم‌سازی را نگه نمی‌دارد؛ این موارد اظهار فروشنده‌اند و به همین شکل به
          خریدار نشان داده می‌شوند. «نمی‌دانم» یک پاسخ معتبر است.
        </p>
        <div className="grid gap-lg md:grid-cols-2">
          <SelectField
            label="وضعیت واکسیناسیون"
            name="vaccinationStatus"
            required
            defaultValue={values.vaccinationStatus ?? ''}
            options={(Object.keys(VACCINATION_FA) as Disclosure[]).map((key) => ({
              value: key,
              label: VACCINATION_FA[key],
            }))}
            disabled={disabled}
            data-testid="listing-vaccination"
          />
          <SelectField
            label="وضعیت عقیم‌سازی"
            name="neuterStatus"
            required
            defaultValue={values.neuterStatus ?? ''}
            options={(Object.keys(NEUTER_FA) as Disclosure[]).map((key) => ({
              value: key,
              label: NEUTER_FA[key],
            }))}
            disabled={disabled}
            data-testid="listing-neuter"
          />
        </div>
        <TextAreaField
          label="یادداشت سلامت (اختیاری)"
          name="healthNoteFa"
          rows={3}
          defaultValue={values.healthNoteFa}
          disabled={disabled}
          data-testid="listing-health-note"
        />
      </fieldset>

      <fieldset className="hz-fieldset border-t border-border-subtle pt-lg">
        <legend className="hz-field__label">روش‌های تحویل که ارائه می‌دهید</legend>
        {DELIVERY_METHODS.map((method: DeliveryMethod) => (
          <label key={method} className="hz-check">
            <input
              type="checkbox"
              name="deliveryMethods"
              value={method}
              defaultChecked={values.deliveryMethods.includes(method)}
              disabled={disabled}
              data-testid={'listing-delivery-' + method}
            />
            <span className="hz-check__text">
              <span className="hz-check__label">{DELIVERY_METHOD_FA[method]}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <ActionRow
        primary={
          <Button type="submit" tone="secondary" loading={pending} loadingLabel="در حال ذخیره…" disabled={pending || disabled} data-testid="save-listing">
            ذخیره اطلاعات آگهی
          </Button>
        }
      />
    </form>
  );
}

/** The advert's pictures, several at once; the first one stored is the main picture. */
export function AddImagesForm({ listingId }: { listingId: string }) {
  return (
    <MultiImageUploader
      action={attachListingMediaAction}
      fields={{ listingId, kind: 'IMAGE' }}
      fileName="file"
      altName="altFa"
      doneFa="تصویر افزوده شد."
      hint="تصویر اول، تصویر اصلی آگهی است."
      testIds={{ form: 'add-media-IMAGE', file: 'media-file-IMAGE', alt: 'media-alt-IMAGE', submit: 'upload-media-IMAGE', result: 'media-result-IMAGE' }}
    />
  );
}

/** The advert's one optional video. */
export function AddVideoForm({ listingId }: { listingId: string }) {
  const [state, submit, pending] = useActionState(attachListingMediaAction, EMPTY);
  return (
    <form action={submit} className="space-y-md" data-testid="add-media-VIDEO">
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="kind" value="VIDEO" />
      {state.message ? (
        <div data-testid="media-result-VIDEO">
          <Alert tone={state.ok ? 'success' : 'error'} title={state.message} />
        </div>
      ) : null}
      <FileField
        label="افزودن ویدئو (اختیاری)"
        name="file"
        accept="video/mp4"
        maxBytes={20 * 1024 * 1024}
        hint="MP4، حداکثر ۲۰ مگابایت. هر آگهی یک ویدئو می‌پذیرد."
        required
        testId="media-file-VIDEO"
      />
      <TextField label="متن جایگزین" name="altFa" required hint="برای کسی که ویدئو را نمی‌بیند، بنویسید چه چیزی در آن است." data-testid="media-alt-VIDEO" />
      <Button type="submit" tone="secondary" disabled={pending} loading={pending} loadingLabel="در حال بارگذاری…" data-testid="upload-media-VIDEO">
        بارگذاری ویدئو
      </Button>
    </form>
  );
}

export function RemoveMediaForm({ listingId, mediaId }: { listingId: string; mediaId: string }) {
  const [state, submit, pending] = useActionState(removeListingMediaAction, EMPTY);
  return (
    <form action={submit} data-testid={'remove-media-form-' + mediaId}>
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="mediaId" value={mediaId} />
      {state.message && !state.ok ? <Alert tone="error" title={state.message} /> : null}
      <Button type="submit" tone="destructive-outline" disabled={pending} data-testid={'remove-media-' + mediaId}>
        حذف
      </Button>
    </form>
  );
}

/** One place earlier in the advert's pictures; the first one is the main picture. */
export function MoveMediaForm({ listingId, mediaId, position }: { listingId: string; mediaId: string; position: number }) {
  const [state, submit, pending] = useActionState(moveListingMediaAction, EMPTY);
  return (
    <form action={submit}>
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="mediaId" value={mediaId} />
      {state.message && !state.ok ? <Alert tone="error" title={state.message} /> : null}
      <IconButton
        type="submit"
        icon="arrowUp"
        label={'یک جا جلوتر بردن تصویر ' + position.toLocaleString('fa-IR')}
        disabled={pending}
        data-testid={'move-media-' + mediaId}
      />
    </form>
  );
}

/** Publish, pause, resume or remove. Only the moves the state machine allows are rendered. */
export function MoveListingForm({
  listingId,
  version,
  to,
  label,
  tone = 'secondary',
  withReason = false,
}: {
  listingId: string;
  version: number;
  to: string;
  label: string;
  tone?: 'primary' | 'secondary' | 'ghost';
  withReason?: boolean;
}) {
  const [state, submit, pending] = useActionState(moveListingAction, EMPTY);
  return (
    <form action={submit} className="space-y-sm" data-testid={'move-form-' + to}>
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="to" value={to} />
      {state.message ? (
        <div data-testid={'move-result-' + to}>
          <Alert tone={state.ok ? 'success' : 'error'} title={state.message} />
        </div>
      ) : null}
      {withReason ? <TextField label="دلیل (اختیاری)" name="reason" data-testid={'move-reason-' + to} /> : null}
      <Button type="submit" tone={tone} disabled={pending} data-testid={'move-' + to}>
        {pending ? 'در حال ثبت…' : label}
      </Button>
    </form>
  );
}

/** A small read-only card used for the animals that cannot be listed yet. */
export function BlockedAnimalCard({
  title,
  blockers,
}: {
  title: string;
  blockers: readonly { code: string; messageFa: string; href?: string; ctaFa?: string }[];
}) {
  return (
    <article className="hz-locked" aria-disabled="true">
      <h3 className="hz-locked__title">
        <Icon name="lockSimple" size="sm" />
        {title}
      </h3>
      <ul className="space-y-2xs" data-testid="animal-blockers">
        {blockers.map((blocker) => (
          <li key={blocker.code} className="hz-locked__why">
            {blocker.messageFa}
            {blocker.href ? (
              <a className="hz-link ms-xs" href={blocker.href}>
                {blocker.ctaFa ?? 'ادامه'}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </article>
  );
}

/** Buy a promotion for one's own published advert (Phase 3, PROMPT-004). */
export function PromotionForm({
  listingId,
  packages,
}: {
  listingId: string;
  packages: readonly { id: string; labelFa: string; priceToman: string | null }[];
}) {
  const [state, submit, pending] = useActionState(startPromotionAction, {});
  const buyable = packages.filter((row) => row.priceToman !== null);
  return (
    <form action={submit} className="mt-md space-y-md" data-testid="promotion-form">
      <input type="hidden" name="listingId" value={listingId} />
      {state.message ? (
        <div data-testid="promotion-result">
          <Alert tone={state.ok ? 'success' : 'error'} title={state.message} />
        </div>
      ) : null}
      {buyable.length === 0 ? (
        <p className="hz-unset hz-unset--action whitespace-normal text-body-sm" data-testid="promotion-unpriced">
          تعرفه بسته‌های تبلیغ هنوز ثبت نشده است؛ تا ثبت مبلغ واقعی، خرید باز نمی‌شود.
        </p>
      ) : (
        <>
          <SelectField
            label="بسته تبلیغ"
            name="packageId"
            required
            options={buyable.map((row) => ({
              value: row.id,
              label: row.labelFa + ' — ' + Number(row.priceToman).toLocaleString('fa-IR') + ' تومان',
            }))}
            data-testid="promotion-package"
          />
          <Button type="submit" tone="secondary" disabled={pending} data-testid="buy-promotion" loading={pending} loadingLabel="در حال ثبت…">
            ثبت بسته تبلیغ
          </Button>
        </>
      )}
    </form>
  );
}
