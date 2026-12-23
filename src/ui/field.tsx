'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_FOCUS } from '../media/focus.ts';
import { Icon } from './icon.tsx';
import { ImageCrop } from './image-crop.tsx';
import type { IconName } from './icon-paths.ts';
import { isValidNationalId, MOBILE_PATTERN, normalizeMobile, toLatinDigits } from '../domain/identity.ts';
import { formatJalaliInput, parseDateInput } from '../domain/jalali.ts';

/**
 * Form fields — DS *Field*, *TextField*, *SelectField*, *TextAreaField*,
 * *LocationField*, *FileField* (`.hz-field`, `.hz-input`, `.hz-select`,
 * `.hz-textarea`, `.hz-file`).
 *
 * The label sits above the control, the hint below it and the error below the
 * hint. The error is wired with `aria-invalid` and `aria-describedby` and
 * announced through `role="alert"`; hint and error share one describedby list,
 * so the hint is not lost when an error appears. Text fields draw focus with
 * their own 2px border (bundle), not an outer ring.
 */
interface FieldShellProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  /**
   * Show «(اختیاری)» — a form marks its required fields or its optional ones,
   * never both, so «(اختیاری)» appears only where asked for (CMPA2-023).
   */
  optional?: boolean;
  /** Extra row under the control, at the end (TextArea counter, success line). */
  end?: ReactNode;
  children: (ids: { inputId: string; describedBy: string | undefined; invalid: boolean }) => ReactNode;
}

export function Field({ label, hint, error, required, optional = false, end, children }: FieldShellProps) {
  const id = useId();
  const inputId = id + '-input';
  const hintId = id + '-hint';
  const errorId = id + '-error';
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="hz-field">
      <label htmlFor={inputId} className="hz-field__label">
        {label}
        {required ? (
          <span className="hz-field__req" aria-hidden="true">
            *
          </span>
        ) : optional ? (
          <span className="hz-field__opt">(اختیاری)</span>
        ) : null}
      </label>
      {children({ inputId, describedBy, invalid: Boolean(error) })}
      {hint || end ? (
        <div className="flex items-start justify-between gap-sm">
          {hint ? (
            <div id={hintId} className="hz-field__hint">
              {hint}
            </div>
          ) : (
            <span />
          )}
          {end}
        </div>
      ) : null}
      {error ? (
        <div id={errorId} role="alert" className="hz-field__error">
          <Icon name="warning" size="xs" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  required,
  ltr = false,
  suffix,
  size = 'md',
  iconStart,
  end,
  className = '',
  ...rest
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  /** Identifiers, codes and phone numbers read left-to-right (§24.3). */
  ltr?: boolean;
  /** A unit at the end: «تومان»، «کیلوگرم». */
  suffix?: string;
  /** `sm` (40px) for filter bars and table toolbars (CMPB-012). */
  size?: 'md' | 'sm';
  /** A leading icon inside the field (DS `.hz-input-wrap--icon`). */
  iconStart?: IconName;
  /** One action at the inline end (an IconButton), DS `.hz-input-wrap--action`. */
  end?: ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>) {
  // Every date field speaks the Persian calendar (CMPA2-034); the stored value stays ISO.
  if (rest.type === 'date') {
    return (
      <JalaliDateField
        label={label}
        hint={hint}
        error={error}
        required={required}
        name={String(rest.name ?? '')}
        defaultValue={rest.defaultValue === undefined || rest.defaultValue === null ? '' : String(rest.defaultValue)}
        disabled={rest.disabled}
        testId={(rest as Record<string, unknown>)['data-testid'] as string | undefined}
      />
    );
  }
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {({ inputId, describedBy, invalid }) => {
        const input = (
          <input
            id={inputId}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-required={required || undefined}
            dir={ltr ? 'ltr' : undefined}
            className={['hz-input', ltr ? 'hz-input--ltr' : '', size === 'sm' ? 'hz-input--sm' : '', className].filter(Boolean).join(' ')}
            {...rest}
          />
        );
        if (iconStart || end) {
          return (
            <span className={['hz-input-wrap', iconStart ? 'hz-input-wrap--icon' : '', end ? 'hz-input-wrap--action' : ''].filter(Boolean).join(' ')}>
              {iconStart ? (
                <span className="hz-input-wrap__icon" aria-hidden="true">
                  <Icon name={iconStart} size="sm" />
                </span>
              ) : null}
              {input}
              {end ? <span className="hz-input-wrap__action">{end}</span> : null}
            </span>
          );
        }
        return suffix ? (
          <span className="hz-input-wrap hz-input-wrap--suffix">
            {input}
            <span className="hz-input-wrap__suffix">{suffix}</span>
          </span>
        ) : (
          input
        );
      }}
    </Field>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  required,
  optional,
  rows = 3,
  className = '',
  onChange,
  ...rest
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
} & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  // With a maxLength the limit is visible as it is reached, never a silent cut (CMPB-010).
  const max = typeof rest.maxLength === 'number' ? rest.maxLength : null;
  const [length, setLength] = useState(() => String(rest.defaultValue ?? rest.value ?? '').length);
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      optional={optional}
      end={
        max !== null ? (
          <span className={length >= max ? 'hz-field__hint text-status-warning-text' : 'hz-field__hint'} aria-live="polite">
            {length.toLocaleString('fa-IR') + ' / ' + max.toLocaleString('fa-IR')}
          </span>
        ) : undefined
      }
    >
      {({ inputId, describedBy, invalid }) => (
        <textarea
          id={inputId}
          rows={rows}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          className={['hz-textarea', className].join(' ').trim()}
          onChange={(event) => {
            setLength(event.target.value.length);
            onChange?.(event);
          }}
          {...rest}
        />
      )}
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  required,
  options,
  groups,
  placeholder = 'انتخاب کنید',
  size = 'md',
  loading = false,
  className = '',
  ...rest
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  options: ReadonlyArray<{ value: string; label: string }>;
  /** Options under `<optgroup>` labels, after the ungrouped `options` (CMPB-009). */
  groups?: ReadonlyArray<{ label: string; options: ReadonlyArray<{ value: string; label: string }> }>;
  placeholder?: string;
  size?: 'md' | 'sm';
  /** Options still being fetched: disabled, «در حال بارگذاری…», aria-busy. */
  loading?: boolean;
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'>) {
  return (
    <Field label={label} hint={hint} error={error} required={required}>
      {({ inputId, describedBy, invalid }) => (
        <span className="hz-select-wrap">
          <select
            id={inputId}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-required={required || undefined}
            className={['hz-select', size === 'sm' ? 'hz-select--sm' : '', className].filter(Boolean).join(' ')}
            {...(rest.value === undefined && rest.defaultValue === undefined ? { defaultValue: '' } : {})}
            {...rest}
            disabled={loading || rest.disabled}
            aria-busy={loading || undefined}
          >
            {/* A required choice cannot be put back to «انتخاب کنید» (CMPB-008). */}
            <option value="" disabled={required}>
              {loading ? 'در حال بارگذاری…' : placeholder}
            </option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
            {groups?.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </span>
      )}
    </Field>
  );
}

/**
 * Location field.
 *
 * No map provider is configured yet (MAP-001), so the map is presented as
 * unavailable while manual entry stays fully usable. An empty residence location
 * must not block KYC, animal registration or kennel submission (§6.2, §15.2).
 */
export function LocationField({
  label,
  hint,
  error,
  required,
  mapAvailable,
  value,
  onChange,
  onPickOnMap,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  mapAvailable: boolean;
  value: string;
  onChange?: (next: string) => void;
  onPickOnMap?: () => void;
}) {
  return (
    <div className="space-y-sm">
      <Field label={label} hint={hint} error={error} required={required}>
        {({ inputId, describedBy, invalid }) => (
          <textarea
            id={inputId}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-required={required || undefined}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            rows={3}
            className="hz-textarea"
          />
        )}
      </Field>
      {mapAvailable ? (
        <button type="button" onClick={onPickOnMap} className="hz-btn hz-btn--ghost hz-btn--sm">
          <Icon name="mapPin" size="sm" />
          انتخاب موقعیت روی نقشه
        </button>
      ) : (
        <p className="hz-caption">انتخاب موقعیت روی نقشه در این نسخه در دسترس نیست؛ نشانی را دستی وارد کنید.</p>
      )}
    </div>
  );
}

/**
 * A file input that refuses an oversized file in the browser — DS *FileField*.
 *
 * Uploads travel through a Server Action, and a request larger than the body
 * limit fails before any of the product's own checks run. This says the reason
 * in the form, in Persian, and clears the selection so the request is never
 * sent. The server still applies the real limit, the accepted types and the
 * signature check: this is a courtesy, not the rule.
 */
export function FileField({
  label,
  name,
  accept,
  maxBytes,
  hint,
  required,
  testId,
}: {
  label: string;
  name: string;
  accept: string;
  maxBytes: number;
  hint?: string;
  required?: boolean;
  testId?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<{ name: string; sizeFa: string } | null>(null);
  const megabytes = Math.floor(maxBytes / (1024 * 1024));

  // Persian digits, and the accepted formats by name rather than MIME type (CMPA2-025).
  const sizeFa = (bytes: number): string => {
    const mb = bytes / (1024 * 1024);
    return mb >= 1
      ? mb.toLocaleString('fa-IR', { maximumFractionDigits: 1 }) + ' مگابایت'
      : Math.max(1, Math.round(bytes / 1024)).toLocaleString('fa-IR') + ' کیلوبایت';
  };
  const formatsFa = accept
    .split(',')
    .map((type) => {
      const sub = type.trim().split('/').pop() ?? '';
      return sub === '*' ? 'تصویر' : sub === 'jpeg' ? 'JPG' : sub.replace('.', '').toUpperCase();
    })
    .filter((value, index, all) => value !== '' && all.indexOf(value) === index)
    .join('، ');

  return (
    <Field label={label} hint={hint} required={required} error={error ?? undefined}>
      {({ inputId, describedBy, invalid }) => (
        <div className={['hz-file', chosen ? '' : 'hz-file--empty', invalid ? 'hz-file--invalid' : ''].join(' ').trim()}>
          <span className="hz-file__icon" aria-hidden="true">
            <Icon name={invalid ? 'warning' : chosen ? 'fileText' : 'uploadSimple'} size="md" />
          </span>
          <span className="hz-file__body">
            <span className="hz-file__name" data-testid={testId ? testId + '-name' : undefined}>
              {chosen ? (
                <bdi dir="auto" title={chosen.name}>
                  {chosen.name}
                </bdi>
              ) : (
                'فایلی انتخاب نشده'
              )}
            </span>
            <span className="hz-file__meta">{chosen ? chosen.sizeFa : (formatsFa ? formatsFa + '، ' : '') + 'حداکثر ' + megabytes.toLocaleString('fa-IR') + ' مگابایت'}</span>
          </span>
          <span className="hz-file__actions">
            <input
              id={inputId}
              name={name}
              type="file"
              accept={accept}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file && file.size > maxBytes) {
                  setError('حجم این فایل بیش از حد مجاز است (حداکثر ' + megabytes.toLocaleString('fa-IR') + ' مگابایت).');
                  event.target.value = '';
                  setChosen(null);
                  return;
                }
                setError(null);
                setChosen(file ? { name: file.name, sizeFa: sizeFa(file.size) } : null);
              }}
              className="hz-visually-hidden"
              data-testid={testId}
            />
            <label htmlFor={inputId} className="hz-btn hz-btn--secondary hz-btn--sm">
              <Icon name="uploadSimple" size="xs" />
              {chosen ? 'جایگزینی' : 'انتخاب فایل'}
            </label>
            {chosen ? (
              <button
                type="button"
                className="hz-icon-btn"
                aria-label={'حذف فایل ' + chosen.name}
                onClick={() => {
                  const input = document.getElementById(inputId) as HTMLInputElement;
                  input.value = '';
                  setChosen(null);
                  input.focus();
                }}
                data-testid={testId ? testId + '-clear' : undefined}
              >
                <Icon name="trash" size="sm" />
              </button>
            ) : null}
          </span>
        </div>
      )}
    </Field>
  );
}

/**
 * DS *NationalIdField*: ten digits, left to right, the check digit tested as
 * the person leaves the field (the server tests it again). Once KYC is approved
 * it is a real read-only input whose label is wired to it (CMPB-006, CMPB-007).
 */
export function NationalIdField({
  name,
  defaultValue = '',
  locked = false,
  testId,
}: {
  name: string;
  defaultValue?: string;
  locked?: boolean;
  testId?: string;
}) {
  const [state, setState] = useState<'idle' | 'valid' | 'invalid' | 'short'>('idle');
  return (
    <Field
      label="کد ملی"
      required={!locked}
      hint={locked ? 'کد ملی پس از تأیید احراز هویت قابل تغییر نیست.' : state === 'valid' ? undefined : 'ده رقم، بدون خط تیره.'}
      error={
        state === 'invalid'
          ? 'کد ملی واردشده معتبر نیست؛ رقم‌ها را دوباره بررسی کنید.'
          : state === 'short'
            ? 'کد ملی باید دقیقاً ده رقم باشد.'
            : undefined
      }
      end={
        state === 'valid' ? (
          <span className="hz-field__hint inline-flex items-center gap-2xs text-status-success-text">
            <Icon name="checkCircle" size="xs" />
            کد ملی معتبر است
          </span>
        ) : undefined
      }
    >
      {({ inputId, describedBy, invalid }) => (
        <input
          id={inputId}
          name={name}
          defaultValue={defaultValue}
          readOnly={locked}
          aria-readonly={locked || undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-required={!locked || undefined}
          dir="ltr"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          className="hz-input hz-input--ltr"
          onBlur={(event) => {
            if (locked) return;
            const value = toLatinDigits(event.target.value).trim();
            setState(value === '' ? 'idle' : value.length !== 10 ? 'short' : isValidNationalId(value) ? 'valid' : 'invalid');
          }}
          onChange={() => (state !== 'idle' ? setState('idle') : undefined)}
          data-testid={testId}
        />
      )}
    </Field>
  );
}

/**
 * DS *MobileField*: one LTR input for `09xxxxxxxxx`. Persian/Arabic digits,
 * spaces, dashes and a +98/0098 prefix are folded as the person types or
 * pastes, with the same `normalizeMobile` the server uses; the rule is checked
 * on blur, not while typing. A server refusal arrives as `error` (CMPB-001).
 * No `maxLength`: it would cut a pasted «۰۹۹۹ ۰۰۰ ۱۲۳۴» before it is folded.
 */
export function MobileField({
  name,
  label = 'شماره موبایل',
  hint,
  error,
  required = false,
  defaultValue = '',
  readOnly = false,
  disabled = false,
  testId,
}: {
  name: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  defaultValue?: string;
  /** While the form is sending (DS state «در حال ارسال»). */
  readOnly?: boolean;
  disabled?: boolean;
  testId?: string;
}) {
  const [bad, setBad] = useState(false);
  return (
    <Field
      label={label}
      required={required}
      hint={hint}
      error={error ?? (bad ? 'شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.' : undefined)}
    >
      {({ inputId, describedBy, invalid }) => (
        <input
          id={inputId}
          name={name}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="09xxxxxxxxx"
          defaultValue={defaultValue}
          required={required}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          dir="ltr"
          className="hz-input hz-input--ltr"
          onChange={(event) => {
            const raw = event.target.value;
            // Fold only when there is something to fold, so the caret does not jump on every key.
            if (/\D/.test(raw)) {
              const digits = toLatinDigits(raw).replace(/[^\d+]/g, '');
              event.target.value = /^(\+|00)98\d{10}$/.test(digits) ? normalizeMobile(digits) : digits.replace(/\+/g, '');
            }
            if (bad) setBad(false);
          }}
          onBlur={(event) => {
            const value = event.target.value.trim();
            if (value !== '' && MOBILE_PATTERN.test(normalizeMobile(value))) event.target.value = normalizeMobile(value);
            setBad(value !== '' && !MOBILE_PATTERN.test(normalizeMobile(value)));
          }}
          data-testid={testId}
        />
      )}
    </Field>
  );
}

/**
 * DS *JalaliDateField*: the date is typed in the Persian calendar
 * («۱۴۰۵/۰۷/۰۱», Persian or Latin digits) and shown back in it, while the form
 * posts the ISO civil date the server stores. An ISO Gregorian date (autofill,
 * an old link) is accepted too and shown in Jalali. Below the field: the
 * weekday and month in words, so a mistyped digit is visible.
 */
export function JalaliDateField({
  label,
  name,
  defaultValue = '',
  hint,
  error,
  required,
  disabled,
  testId,
}: {
  label: string;
  name: string;
  /** ISO civil date. */
  defaultValue?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  testId?: string;
}) {
  const [text, setText] = useState(() => (defaultValue ? formatJalaliInput(defaultValue) : ''));
  const [iso, setIso] = useState(defaultValue);
  const [bad, setBad] = useState(false);
  const words = iso
    ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'))
    : null;
  return (
    <Field
      label={label}
      hint={words ?? hint ?? 'سال/ماه/روز، مثلاً ۱۴۰۵/۰۷/۰۱'}
      error={error ?? (bad ? 'تاریخ را به شکل سال/ماه/روز وارد کنید، مثلاً ۱۴۰۵/۰۷/۰۱.' : undefined)}
      required={required}
    >
      {({ inputId, describedBy, invalid }) => (
        <>
          <input
            id={inputId}
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            placeholder="۱۴۰۵/۰۷/۰۱"
            className="hz-input hz-input--ltr"
            value={text}
            required={required}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-required={required || undefined}
            onChange={(event) => {
              setText(event.target.value);
              const parsed = parseDateInput(event.target.value);
              setIso(parsed ?? '');
              if (parsed) setBad(false);
            }}
            onBlur={() => {
              if (iso) setText(formatJalaliInput(iso));
              setBad(text.trim() !== '' && !iso);
            }}
            data-testid={testId}
          />
          <input type="hidden" name={name} value={iso} disabled={disabled} />
        </>
      )}
    </Field>
  );
}

/**
 * DS *Radio* group: `<fieldset class="hz-fieldset">` with the legend styled as a
 * field label and one `.hz-radio` row per option. Uncontrolled unless `value`
 * and `onChange` are both given (CMPB-018, CMPA2-024).
 */
export function RadioGroup({
  legend,
  name,
  options,
  required = false,
  defaultValue,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: ReadonlyArray<{ value: string; label: ReactNode; testId?: string }>;
  required?: boolean;
  defaultValue?: string | null;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <fieldset className="hz-fieldset">
      <legend className="hz-field__label">
        {legend}
        {required ? (
          <span className="hz-field__req" aria-hidden="true">
            {' *'}
          </span>
        ) : null}
      </legend>
      {options.map((option) => (
        <label key={option.value} className="hz-radio">
          <input
            type="radio"
            name={name}
            value={option.value}
            required={required}
            {...(onChange ? { checked: value === option.value, onChange: () => onChange(option.value) } : { defaultChecked: defaultValue === option.value })}
            data-testid={option.testId}
          />
          <span className="hz-radio__text">
            <span>{option.label}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/**
 * DS *ImageUploader* (`.hz-image-up`, CMPA2-032): the chosen image previewed in
 * its frame before it is sent, «افزودن / تغییر تصویر» as the label of the
 * hidden file input, «حذف تصویر» to clear the choice, and the size checked on
 * pick. The preview is local (an object URL); nothing is uploaded until the
 * form is submitted. The focal point is set on the chosen picture (`ImageCrop`)
 * and sent with it as `<name>FocusX` / `<name>FocusY`.
 */
export function ImageField({
  label,
  name,
  accept = 'image/jpeg,image/png',
  maxBytes,
  hint,
  required,
  shape = 'square',
  testId,
}: {
  label: string;
  name: string;
  accept?: string;
  maxBytes: number;
  hint?: string;
  required?: boolean;
  shape?: 'avatar' | 'square' | 'cover';
  testId?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [focus, setFocus] = useState(DEFAULT_FOCUS);
  const megabytes = Math.floor(maxBytes / (1024 * 1024));
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);
  return (
    <Field label={label} hint={hint ?? 'JPG یا PNG، حداکثر ' + megabytes.toLocaleString('fa-IR') + ' مگابایت.'} required={required} error={error ?? undefined}>
      {({ inputId, describedBy, invalid }) => (
        <div className="hz-image-up">
          {preview ? (
            <>
              <ImageCrop src={preview} focus={focus} onChange={setFocus} hintId={inputId + '-focus-hint'} testId={testId ? testId + '-preview' : undefined} />
              <input type="hidden" name={name + 'FocusX'} value={focus.x} />
              <input type="hidden" name={name + 'FocusY'} value={focus.y} />
            </>
          ) : (
            <div className={'hz-media hz-image-up__preview hz-image-up__preview--' + shape + (invalid ? ' hz-image-up__preview--invalid' : '')} data-testid={testId ? testId + '-preview' : undefined}>
              <div className="hz-media__empty">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/logo/symbol.svg" alt="" />
                <span className="hz-caption">تصویر انتخاب نشده</span>
              </div>
            </div>
          )}
          <div className="hz-image-up__actions">
            <input
              ref={inputRef}
              id={inputId}
              name={name}
              type="file"
              accept={accept}
              required={required}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className="hz-visually-hidden"
              data-testid={testId}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file && file.size > maxBytes) {
                  setError('حجم این تصویر بیش از حد مجاز است (حداکثر ' + megabytes.toLocaleString('fa-IR') + ' مگابایت).');
                  event.target.value = '';
                  setPreview(null);
                  return;
                }
                setError(null);
                setFocus(DEFAULT_FOCUS);
                setPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
            <label htmlFor={inputId} className="hz-btn hz-btn--secondary hz-btn--sm">
              <Icon name="uploadSimple" size="xs" />
              {preview ? 'تغییر تصویر' : 'افزودن تصویر'}
            </label>
            {preview ? (
              <button
                type="button"
                className="hz-btn hz-btn--ghost hz-btn--sm"
                onClick={() => {
                  if (inputRef.current) inputRef.current.value = '';
                  setPreview(null);
                  setError(null);
                }}
              >
                <Icon name="trash" size="xs" />
                حذف تصویر
              </button>
            ) : null}
          </div>
        </div>
      )}
    </Field>
  );
}
