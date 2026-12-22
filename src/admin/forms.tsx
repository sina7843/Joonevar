'use client';

import { useActionState, useRef, useState } from 'react';
import { Alert } from '../ui/alert.tsx';
import { Button, ButtonLink } from '../ui/button.tsx';
import { SelectField, TextField } from '../ui/field.tsx';
import { Icon } from '../ui/icon.tsx';
import { Result, submitWith } from '../vets/directory-forms.tsx';
import type { MergePair } from './merge.ts';
import { MERGE_KIND_PATH, choiceProblem, type MergeFieldRow, type MergeKind } from './merge-model.ts';
import { mergeRecordAction, type MergeFormState } from './actions.ts';

const EMPTY: MergeFormState = {};

export interface MergeOption {
  readonly id: string;
  readonly nameFa: string;
}

/** Step one: which two records. A plain GET form, so the compared pair has an address of its own. */
export function MergePairForm({ kind, options, duplicateId, primaryId }: { kind: MergeKind; options: readonly MergeOption[]; duplicateId: string; primaryId: string }) {
  const choices = options.map((option) => ({ value: option.id, label: option.nameFa }));
  return (
    <form action="/admin/merge" className="mt-lg space-y-md" data-testid="merge-form">
      <input type="hidden" name="kind" value={kind} />
      <SelectField label="رکورد تکراری" name="duplicate" required options={choices} defaultValue={duplicateId} data-testid="merge-duplicate" />
      <SelectField label="رکورد اصلی" name="primary" required options={choices} defaultValue={primaryId} data-testid="merge-primary" />
      <Button type="submit" tone="secondary" data-testid="merge-compare">
        مقایسه دو رکورد
      </Button>
    </form>
  );
}

function Value({ row, side }: { row: MergeFieldRow; side: 'kept' | 'duplicate' }) {
  const value = row[side];
  if (value === null) return <span className="hz-merge__value hz-merge__value--empty">— وارد نشده</span>;
  return <span className="hz-merge__value">{row.ltr ? <bdi dir="ltr">{value}</bdi> : value}</span>;
}

/**
 * DS *MergeTool* (CMPB-109, DEC-0267): the two records side by side, one choice
 * for every field they disagree on, the result before it is applied, and a
 * confirmation in place that names both records (CMPB-078). The duplicate is
 * kept and marked merged, never deleted.
 *
 * Both versions travel with the form, so a record edited by someone else since
 * the comparison was opened is refused instead of silently merged.
 */
export function MergeTool({ kind, pair }: { kind: MergeKind; pair: MergePair }) {
  const { kept, duplicate, fields, bothOwned } = pair;
  const [state, submit, pending] = useActionState(mergeRecordAction, EMPTY);
  const [choices, setChoices] = useState<Record<string, string>>(() => Object.fromEntries(fields.flatMap((row) => (row.preset ? [[row.key, row.preset]] : []))));
  const [confirming, setConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const open = fields.filter((row) => row.state === 'CHOOSE' && !choices[row.key]).length;
  const address = (slug: string | null) => (slug ? MERGE_KIND_PATH[kind] + slug : 'بدون نشانی عمومی');
  const resultOf = (row: MergeFieldRow) => (row.state === 'CHOOSE' ? (choices[row.key] === 'DUPLICATE' ? row.duplicate : choices[row.key] ? row.kept : undefined) : row.kept);

  return (
    <form ref={form} onSubmit={submitWith(submit)} data-testid="merge-tool">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="duplicate" value={duplicate.id + ':' + duplicate.version} />
      <input type="hidden" name="primaryId" value={kept.id} />
      <input type="hidden" name="primaryVersion" value={kept.version} />
      <div className="hz-merge">
        <div className="hz-card hz-merge__main">
          <Result state={state} testId="merge-result" />
          {bothOwned ? (
            <Alert tone="warning" title="هر دو رکورد مالک دارند">
              این دو رکورد را دو حساب متفاوت مدیریت می‌کنند. پیش از ادغام، تکلیف مالکیت را در صف Claim روشن کنید.
            </Alert>
          ) : null}
          <div className="hz-merge__records" data-testid="merge-records">
            <div className="hz-merge__record hz-merge__record--kept">
              <span className="hz-merge__role">
                <Icon name="checkCircle" size="xs" />
                رکورد اصلی — می‌ماند
              </span>
              <span className="hz-merge__name">{kept.nameFa}</span>
              <span className="hz-merge__meta">{address(kept.slug)}</span>
            </div>
            <div className="hz-merge__record hz-merge__record--discarded">
              <span className="hz-merge__role">رکورد تکراری — ادغام‌شده علامت می‌خورد</span>
              <span className="hz-merge__name">{duplicate.nameFa}</span>
              <span className="hz-merge__meta">{address(duplicate.slug)}</span>
            </div>
          </div>
          <div>
            <ButtonLink tone="ghost" size="sm" href={'/admin/merge?kind=' + kind + '&duplicate=' + kept.id + '&primary=' + duplicate.id} data-testid="merge-swap">
              جابه‌جایی اصلی و تکراری
            </ButtonLink>
          </div>

          <div className="hz-merge__fields">
            <div className="hz-merge__row hz-merge__row--head" aria-hidden="true">
              <span>فیلد</span>
              <span>اصلی</span>
              <span>تکراری</span>
            </div>
            {fields.map((row) =>
              row.state === 'CHOOSE' ? (
                <div key={row.key} className="hz-merge__row" role="radiogroup" aria-labelledby={'merge-f-' + row.key} data-testid={'merge-field-' + row.key}>
                  <span className="hz-merge__field" id={'merge-f-' + row.key}>
                    {row.labelFa}
                  </span>
                  {(['KEPT', 'DUPLICATE'] as const).map((choice) => (
                    <label key={choice} className="hz-option">
                      <input
                        type="radio"
                        name={'choice:' + row.key}
                        value={choice}
                        checked={choices[row.key] === choice}
                        // An empty value never replaces a filled one.
                        disabled={choice === 'DUPLICATE' && row.duplicate === null}
                        onChange={() => {
                          setChoices((current) => ({ ...current, [row.key]: choice }));
                          setConfirming(false);
                        }}
                        required
                        data-testid={'merge-choice-' + row.key + '-' + choice}
                      />
                      <span className="hz-option__text">
                        <span className="hz-merge__src">{choice === 'KEPT' ? 'اصلی' : 'تکراری'}</span>
                        <Value row={row} side={choice === 'KEPT' ? 'kept' : 'duplicate'} />
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <div key={row.key} className="hz-merge__row">
                  <span className="hz-merge__field">{row.labelFa}</span>
                  <span className="hz-merge__same">
                    {row.state === 'LOCKED' ? (
                      <span>
                        همیشه از رکورد اصلی: <Value row={row} side="kept" />
                      </span>
                    ) : row.kept === null ? (
                      'در هیچ‌کدام ثبت نشده'
                    ) : (
                      <span>
                        یکسان در هر دو: <Value row={row} side="kept" />
                      </span>
                    )}
                  </span>
                </div>
              ),
            )}
          </div>
        </div>

        <aside className="hz-card hz-merge__result" aria-labelledby="merge-result-title">
          <h2 className="hz-card__title" id="merge-result-title">
            نتیجه ادغام
          </h2>
          <dl className="hz-kv" data-testid="merge-preview">
            {fields.map((row) => {
              const value = resultOf(row);
              return (
                <div key={row.key} className="hz-kv__row">
                  <dt className="hz-kv__key">{row.labelFa}</dt>
                  <dd className="hz-kv__value">
                    {value === undefined ? <span className="hz-merge__pending">انتخاب نشده</span> : value === null ? '—' : row.ltr ? <bdi dir="ltr">{value}</bdi> : value}
                  </dd>
                </div>
              );
            })}
          </dl>
          <p className="text-caption text-text-secondary">نشانی عمومی رکورد تکراری به رکورد اصلی می‌رود. وابستگی‌های رکورد تکراری روی خودش می‌ماند.</p>
          <TextField label="دلیل ادغام" name="reason" required maxLength={500} hint="در تاریخچه می‌ماند و بعداً قابل بازبینی است." data-testid="merge-reason" />
          {confirming ? (
            <div className="hz-alert hz-alert--warning" role="alertdialog" aria-labelledby="merge-confirm-title" data-testid="merge-confirmation">
              <div className="hz-alert__body">
                <span className="hz-alert__title" id="merge-confirm-title">
                  {'«' + duplicate.nameFa + '» تکراری «' + kept.nameFa + '» ثبت شود؟'}
                </span>
                <span>مقدارهای انتخاب‌شده روی رکورد اصلی نوشته می‌شود و این کار در تاریخچه با دلیل می‌ماند.</span>
                <div className="hz-alert__actions">
                  <Button type="submit" tone="destructive" size="sm" disabled={pending} data-testid="merge-confirm" loading={pending} loadingLabel="در حال ادغام…">
                    تأیید ادغام
                  </Button>
                  <Button type="button" tone="secondary" size="sm" disabled={pending} onClick={() => setConfirming(false)}>
                    انصراف
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              size="lg"
              block
              disabled={pending || choiceProblem(fields, choices) !== null}
              onClick={() => {
                if (form.current?.reportValidity()) setConfirming(true);
              }}
              data-testid="merge-submit"
            >
              ادغام دو رکورد
            </Button>
          )}
          <p role="status" className="text-caption text-text-secondary" data-testid="merge-open-count">
            {open === 0 ? 'همه فیلدها مشخص است.' : open.toLocaleString('fa-IR') + ' فیلد انتخاب نشده است.'}
          </p>
        </aside>
      </div>
    </form>
  );
}
