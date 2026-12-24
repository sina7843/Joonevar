'use client';

import { OtpField } from '../../src/ui/otp-field.tsx';
import { useActionState } from 'react';
import { Alert } from '../../src/ui/alert.tsx';
import { ActionRow, Button } from '../../src/ui/button.tsx';
import { Avatar } from '../../src/ui/avatar.tsx';
import { FileField, LocationField, MobileField, NationalIdField, TextField } from '../../src/ui/field.tsx';
import { useState } from 'react';
import { PlaceFields, type PlaceNames } from '../../src/ui/place-fields.tsx';
import {
  completeProfileAction,
  confirmMobileChangeAction,
  saveAvatarAction,
  saveProfileAction,
  saveResidenceAction,
  startMobileChangeAction,
  type FormState,
} from './actions.ts';

const EMPTY: FormState = {};

function Result({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <Alert
      tone={state.tone === 'success' ? 'success' : state.tone === 'error' ? 'error' : 'info'}
      title={state.message}
    />
  );
}

export interface ProfileValues {
  readonly firstName: string;
  readonly lastName: string;
  readonly nationalId: string;
  readonly birthDate: string;
  readonly displayName: string;
  readonly displayNameVisible: boolean;
}

/**
 * Identity fields (§6.2, §6.4).
 *
 * After KYC approval the national id is read-only while the name and birth date
 * stay directly editable — no support gate and no second KYC.
 */
export function IdentityForm({
  values,
  nationalIdLocked,
  mode,
  next,
  primary = true,
}: {
  values: Partial<ProfileValues>;
  nationalIdLocked: boolean;
  mode: 'complete' | 'edit';
  next?: string | null;
  /** One primary per view: a page whose next step is elsewhere passes false. */
  primary?: boolean;
}) {
  const [state, submit, pending] = useActionState(
    mode === 'complete' ? completeProfileAction : saveProfileAction,
    EMPTY,
  );

  return (
    <form action={submit} className="space-y-lg" data-testid="identity-form">
      <Result state={state} />
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <TextField label="نام" name="firstName" required defaultValue={values.firstName ?? ''} data-testid="first-name" />
      <TextField label="نام خانوادگی" name="lastName" required defaultValue={values.lastName ?? ''} data-testid="last-name" />

      <NationalIdField
        name="nationalId"
        defaultValue={values.nationalId ?? ''}
        locked={nationalIdLocked}
        testId={nationalIdLocked ? 'national-id-readonly' : 'national-id'}
      />

      <TextField
        label="تاریخ تولد"
        name="birthDate"
        required
        ltr
        type="date"
        defaultValue={values.birthDate ?? ''}
        data-testid="birth-date"
      />
      <TextField
        label="نام نمایشی"
        name="displayName"
        required
        hint="نامی که در صورت روشن‌بودن نمایش، دیگران می‌بینند."
        defaultValue={values.displayName ?? ''}
        data-testid="display-name"
      />
      <label className="hz-check">
        <input
          type="checkbox"
          name="displayNameVisible"
          defaultChecked={values.displayNameVisible ?? false}
          data-testid="display-name-visible"
        />
        <span className="hz-check__text">
          <span className="hz-check__label">نام نمایشی برای دیگران دیده شود</span>
        </span>
      </label>

      <ActionRow
        primary={
          <Button type="submit" tone={primary ? 'primary' : 'secondary'} size={primary ? 'lg' : 'md'} block={mode === 'complete'} loading={pending} disabled={pending} loadingLabel="در حال ذخیره…" data-testid="save-identity">
            {mode === 'complete' ? 'ادامه' : 'ذخیره اطلاعات هویتی'}
          </Button>
        }
      />
    </form>
  );
}

/** The account's photo, and the holder's own choice to let other people see it (DEC-0289). */
export function AvatarForm({ initial, fileId, shared }: { initial: string; fileId: string | null; shared: boolean }) {
  const [state, submit, pending] = useActionState(saveAvatarAction, EMPTY);
  return (
    <form action={submit} className="space-y-lg" data-testid="avatar-form">
      <Result state={state} />
      <div className="flex items-center gap-lg">
        <Avatar size="xl" initial={initial} fileId={fileId} />
        <p className="hz-body-sm text-text-secondary">
          {fileId ? 'این عکس در منوی حساب خودتان دیده می‌شود.' : 'عکسی ثبت نشده است و حروف اول نام شما دیده می‌شود.'}
        </p>
      </div>
      {/* The key empties the picker once the new photo is saved. */}
      <FileField
        key={fileId ?? 'none'}
        label={fileId ? 'جایگزینی عکس' : 'انتخاب عکس'}
        name="avatar"
        accept="image/jpeg,image/png"
        maxBytes={5 * 1024 * 1024}
        testId="avatar-file"
      />
      <label className="hz-check">
        <input type="checkbox" name="avatarShared" defaultChecked={shared} data-testid="avatar-shared" />
        <span className="hz-check__text">
          <span className="hz-check__label">عکس من به دیگران نشان داده شود</span>
          <span className="hz-check__desc">
            طرف گفت‌وگو در بازار حیوان و کارشناس بررسی پرونده آن را می‌بینند. هر وقت بخواهید خاموشش کنید.
          </span>
        </span>
      </label>
      <ActionRow
        primary={
          <Button type="submit" tone="secondary" loading={pending} disabled={pending} loadingLabel="در حال ذخیره…" data-testid="save-avatar">
            ذخیره عکس
          </Button>
        }
        secondary={
          fileId ? (
            <Button type="submit" name="remove" value="1" tone="ghost" disabled={pending} data-testid="remove-avatar">
              حذف عکس
            </Button>
          ) : undefined
        }
      />
    </form>
  );
}

/** Residence is an optional group; an empty one blocks nothing downstream. */
export function ResidenceForm({
  values,
  places,
  mapAvailable = false,
}: {
  places: PlaceNames;
  values: { province?: string | null; city?: string | null; address?: string | null; postalCode?: string | null };
  /** True when a map key is configured; manual entry works either way. */
  mapAvailable?: boolean;
}) {
  const [state, submit, pending] = useActionState(saveResidenceAction, EMPTY);
  const [address, setAddress] = useState(values.address ?? '');

  return (
    <form action={submit} className="space-y-lg" data-testid="residence-form">
      <Result state={state} />
      <p className="text-caption text-text-secondary">
        این بخش اختیاری است. خالی‌بودن آن، تکمیل حساب، احراز هویت و ثبت حیوان را قفل نمی‌کند.
      </p>
      <PlaceFields places={places} province={values.province ?? null} city={values.city ?? null} testIdPrefix="residence-" />
      <LocationField
        label="نشانی"
        mapAvailable={mapAvailable}
        value={address}
        onChange={setAddress}
      />
      <input type="hidden" name="address" value={address} />
      <TextField
        label="کدپستی"
        name="postalCode"
        ltr
        inputMode="numeric"
        hint="اختیاری؛ اگر وارد شود باید ده رقم باشد."
        defaultValue={values.postalCode ?? ''}
        data-testid="postal-code"
      />
      <ActionRow
        primary={
          <Button type="submit" tone="secondary" loading={pending} disabled={pending} loadingLabel="در حال ذخیره…" data-testid="save-residence">
            ذخیره اطلاعات سکونت
          </Button>
        }
      />
    </form>
  );
}

/**
 * Mobile change (§6.4): a code goes to the new number and the current number
 * stays valid until it is verified.
 */
export function MobileChangeForm({ currentMobile }: { currentMobile: string }) {
  const [startState, startSubmit, startPending] = useActionState(startMobileChangeAction, EMPTY);
  const [confirmState, confirmSubmit, confirmPending] = useActionState(confirmMobileChangeAction, EMPTY);
  const challengeId = confirmState.challengeId ?? startState.challengeId;
  const done = confirmState.ok === true && !confirmState.challengeId;

  return (
    <div className="space-y-xl">
      <div className="hz-setting">
        <div className="hz-setting__label">
          <span className="hz-setting__name">شماره فعلی</span>
        </div>
        <div className="hz-setting__end">
          <bdi className="hz-setting__value" dir="ltr" data-testid="current-mobile">
            {currentMobile}
          </bdi>
        </div>
      </div>

      <form action={startSubmit} className="space-y-lg" data-testid="start-mobile-change">
        <Result state={startState} />
        <MobileField label="شماره موبایل جدید" name="mobile" required hint="کد تأیید به شماره جدید ارسال می‌شود. تا تأیید موفق، شماره فعلی معتبر می‌ماند." testId="new-mobile" />
        <ActionRow
          primary={
            <Button type="submit" tone={challengeId && !done ? 'secondary' : 'primary'} loading={startPending} disabled={startPending} loadingLabel="در حال ارسال…" data-testid="send-change-code">
              ارسال کد به شماره جدید
            </Button>
          }
        />
      </form>

      {challengeId && !done ? (
        <form action={confirmSubmit} className="space-y-lg border-t border-border-subtle pt-xl" data-testid="confirm-mobile-change">
          <Result state={confirmState} />
          <input type="hidden" name="challengeId" value={challengeId} />
          <div className="hz-otp-field">
            <p className="hz-field__label">کد تأیید شماره جدید</p>
            <OtpField name="code" label="کد تأیید شماره جدید" testId="change-code" />
          </div>
          <ActionRow
            primary={
              <Button type="submit" loading={confirmPending} disabled={confirmPending} loadingLabel="در حال بررسی…" data-testid="confirm-change">
                تأیید تغییر شماره
              </Button>
            }
          />
        </form>
      ) : null}

      {done ? <Result state={confirmState} /> : null}
    </div>
  );
}
