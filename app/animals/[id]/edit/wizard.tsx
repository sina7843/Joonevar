'use client';

import { useActionState, useRef, useState } from 'react';
import Link from 'next/link';
import { Alert } from '../../../../src/ui/alert.tsx';
import { Button, ButtonLink, StickyActionBar } from '../../../../src/ui/button.tsx';
import { Card, CardFooter } from '../../../../src/ui/card.tsx';
import { Field, ImageField, SelectField, TextField } from '../../../../src/ui/field.tsx';
import { Stepper } from '../../../../src/ui/stepper.tsx';
import { KeyValueList } from '../../../../src/ui/key-value.tsx';
import { SectionHeader } from '../../../../src/ui/section-header.tsx';
import type { ImageFocus } from '../../../../src/media/focus.ts';
import { Icon } from '../../../../src/ui/icon.tsx';
import { RecordImageFrame } from '../../../../src/ui/record-image-frame.tsx';
import { UnsetValue } from '../../../../src/ui/unset.tsx';
import { BreedPicker } from '../../../../src/ui/breed-picker.tsx';
import { formatCivilDateFa } from '../../../../src/domain/calendar.ts';
import {
  registerAnimalAction,
  registerMissingParentAction,
  resolveLineageAction,
  saveAnimalStepAction,
  uploadAnimalPhotoAction,
  type FormState,
} from '../../actions.ts';

const EMPTY: FormState = {};

/** The six steps of the approved PET-004…PET-008 form. */
const STEPS = ['گونه و نژاد', 'جنسیت و تولد', 'مشخصات ظاهری', 'تصویر', 'میکروچیپ', 'منبع شناسایی و مرور'] as const;

export interface WizardAnimal {
  readonly id: string;
  readonly name: string | null;
  readonly breedId: string | null;
  readonly sex: 'MALE' | 'FEMALE' | null;
  readonly birthDate: string | null;
  readonly birthDateApproximate: boolean;
  readonly color: string | null;
  readonly markings: string | null;
  readonly photoFileId: string | null;
  readonly photoFocus: ImageFocus | null;
  readonly declaredMicrochipNumber: string | null;
  readonly origin: 'G0' | 'INTERNAL_G1PLUS' | 'FOREIGN_PEDIGREE';
  readonly generation: number;
  readonly draftStep: number;
  readonly ownPedigreeCode: string | null;
  readonly sirePedigreeCode: string | null;
  readonly damPedigreeCode: string | null;
  readonly lastLineageState: string | null;
}

/** What `/animals/new` shows before the first save creates the draft row. */
const NEW_ANIMAL: WizardAnimal = {
  id: '',
  name: null,
  breedId: null,
  sex: null,
  birthDate: null,
  birthDateApproximate: false,
  color: null,
  markings: null,
  photoFileId: null,
  photoFocus: null,
  declaredMicrochipNumber: null,
  origin: 'G0',
  generation: 0,
  draftStep: 1,
  ownPedigreeCode: null,
  sirePedigreeCode: null,
  damPedigreeCode: null,
  lastLineageState: null,
};

function Result({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <Alert
      tone={state.tone === 'success' ? 'success' : state.tone === 'error' ? 'error' : 'info'}
      title={state.message}
    />
  );
}

/** P07: the step heading inside the step card (the eye goes here, not to the Stepper). */
const stepContext = (step: number): string => 'مرحله ' + step.toLocaleString('fa-IR') + ' از ۶، ' + STEPS[step - 1];

function StepHead({ step }: { step: number }) {
  return (
    <div className="mb-lg">
      <p className="text-caption text-text-secondary">مرحله {step.toLocaleString('fa-IR')} از ۶</p>
      <h2 className="hz-h3">{STEPS[step - 1]}</h2>
    </div>
  );
}

export function AnimalWizard({
  animal = NEW_ANIMAL,
  breeds,
  parentOf,
  sheetFeeFa,
  resumed = false,
}: {
  animal?: WizardAnimal;
  breeds: ReadonlyArray<{ id: string; nameFa: string; nameEn: string }>;
  parentOf: string | null;
  /** «۲۵۰٬۰۰۰ تومان» from the settings; null while the fee is not set (KUSR-024). */
  sheetFeeFa: string | null;
  /** The owner came back to an open draft: say once where it was left (P07). */
  resumed?: boolean;
}) {
  const [step, setStep] = useState(Math.min(Math.max(animal.draftStep, 1), 6));
  const [firstStep] = useState(step);
  const originForm = useRef<HTMLFormElement>(null);
  const [saveState, save, savePending] = useActionState(saveAnimalStepAction, EMPTY);
  const [photoState, uploadPhoto, photoPending] = useActionState(uploadAnimalPhotoAction, EMPTY);
  const [lineageState, resolveLineage, lineagePending] = useActionState(resolveLineageAction, EMPTY);
  const [registerState, register, registerPending] = useActionState(registerAnimalAction, EMPTY);
  // K10 hard state «خطای اعتبارسنجی نام»: an error summary that takes focus, the
  // error under the field, and a link from the summary back to it (KUSR-022).
  const [nameError, setNameError] = useState<string | null>(null);
  const [breedError, setBreedError] = useState<string | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  // A genuinely missing parent stores G0, but the owner still chose the
  // internal-lineage route: the panel, the codes and the CTA must survive a
  // reload, otherwise the way back to the missing parent disappears.
  const [origin, setOrigin] = useState(
    animal.origin === 'G0' && (animal.sirePedigreeCode !== null || animal.damPedigreeCode !== null)
      ? ('INTERNAL_G1PLUS' as const)
      : animal.origin,
  );
  const [hasMicrochip, setHasMicrochip] = useState(animal.declaredMicrochipNumber !== null);

  const back = () => setStep((value) => Math.max(value - 1, 1));

  /**
   * The step advances only after the server has actually stored it.
   *
   * Advancing on click unmounted the step's form before the browser had
   * collected its fields, so the action arrived with empty values and the
   * owner's answers were lost. The saved `draftStep` is now the only thing
   * that moves the form forward.
   */
  const [lastSavedStep, setLastSavedStep] = useState(animal.draftStep);
  if (animal.draftStep !== lastSavedStep) {
    setLastSavedStep(animal.draftStep);
    setStep(Math.min(Math.max(animal.draftStep, 1), 6));
  }
  const next = () => setStep((value) => Math.min(value + 1, 6));

  // «ادامه» with a photo chosen but not stored yet stores it first, and moves on only when the server has it (KUSR-028).
  const photoForm = useRef<HTMLFormElement>(null);
  const [photoThenNext, setPhotoThenNext] = useState(false);
  const [seenPhotoState, setSeenPhotoState] = useState(photoState);
  if (photoState !== seenPhotoState) {
    setSeenPhotoState(photoState);
    if (photoThenNext) {
      setPhotoThenNext(false);
      if (photoState.ok) next();
    }
  }
  const continueFromPhoto = () => {
    const chosen = photoForm.current?.querySelector<HTMLInputElement>('input[type="file"]')?.files?.length;
    if (!chosen) return next();
    setPhotoThenNext(true);
    photoForm.current?.requestSubmit();
  };
  // A saved value of a step already passed, with a way back to that step; nothing for a step not reached yet.
  const withEdit = (target: number, value: React.ReactNode) =>
    value === null || value === undefined || value === '' ? (
      target === step ? <span className="hz-kv__value--empty">در همین مرحله</span> : null
    ) : target < step ? (
      <span className="inline-flex flex-wrap items-center gap-sm">
        {value}
        <button type="button" className="hz-btn hz-btn--ghost hz-btn--sm" onClick={() => setStep(target)} data-testid={'summary-edit-' + target}>
          ویرایش
        </button>
      </span>
    ) : (
      value
    );

  const breedFa = breeds.find((breed) => breed.id === animal.breedId)?.nameFa;
  const photo = { isPrivate: true, fileId: animal.photoFileId, focus: animal.photoFocus, altFa: 'سگ ' + (animal.name ?? 'بدون نام') };

  return (
    <div className="space-y-lg" data-testid="animal-wizard">
      {parentOf ? (
        <Alert tone="info" title="ثبت والد گمشده">
          پس از ثبت این حیوان، به پرونده قبلی برمی‌گردید و نسب دوباره بررسی می‌شود؛ پیش‌نویس و کدهای واردشده شما حفظ شده
          است.{' '}
          <Link href={'/animals/' + parentOf + '/edit?step=6'} className="hz-link">
            بازگشت به پرونده قبلی
          </Link>
        </Alert>
      ) : null}

      {resumed && firstStep > 1 && step === firstStep ? (
        <Alert tone="neutral" title={'پیش‌نویس ثبت حیوان در مرحله ' + firstStep.toLocaleString('fa-IR') + ' ذخیره شده است.'}>
          <span data-testid="open-draft-notice">از همین‌جا ادامه دهید.</span>
        </Alert>
      ) : null}

      <Card>
        <Stepper
          label="مراحل ثبت"
          steps={STEPS.map((label) => ({ label }))}
          current={step}
          onSelect={(target) => setStep(target)}
        />
      </Card>

      <div className="grid items-start gap-xl lg:grid-cols-12">
        <div className="min-w-0 space-y-lg lg:col-span-7">
          <Result state={saveState} />

          {/* K10-M: below 1024 what is already saved stays in one line above the form (KUSR-024). */}
          {step > 1 && step < 6 && breedFa ? (
            <Card variant="compact" className="hz-hide-lg">
              <div className="hz-entity items-center" data-testid="summary-compact">
                <RecordImageFrame {...photo} variant="thumb" />
                <div className="hz-entity__body">
                  <span className="hz-entity__meta">گونه و نژاد</span>
                  <span className="hz-entity__name">{'سگ، ' + breedFa}</span>
                </div>
                <Button tone="ghost" type="button" onClick={() => setStep(1)}>
                  تغییر
                </Button>
              </div>
            </Card>
          ) : null}

          {step === 1 ? (
            <Card>
              <StepHead step={1} />
              <form
                action={save}
                className="space-y-lg"
                data-testid="step-1"
                noValidate
                onSubmit={(event) => {
                  const data = new FormData(event.currentTarget);
                  const name = String(data.get('name') ?? '').trim();
                  const problem = name === '' ? 'نام حیوان را بنویسید.' : name.length > 40 ? 'نام حیوان حداکثر ۴۰ نویسه است.' : null;
                  const breed = String(data.get('breedId') ?? '') === '' ? 'نژاد را از فهرست انتخاب کنید.' : null;
                  setNameError(problem);
                  setBreedError(breed);
                  if (problem || breed) {
                    event.preventDefault();
                    requestAnimationFrame(() => summary.current?.focus());
                  }
                }}
              >
                <input type="hidden" name="animalId" value={animal.id} />
                <input type="hidden" name="step" value="2" />
                {nameError || breedError ? (
                  <div ref={summary} tabIndex={-1} className="hz-alert hz-alert--error" role="alert" data-testid="step-1-errors">
                    <div className="hz-alert__body">
                      <span className="hz-alert__title">{((nameError ? 1 : 0) + (breedError ? 1 : 0)).toLocaleString('fa-IR') + ' مورد را اصلاح کنید'}</span>
                      <ul className="m-0 list-none p-0">
                        {breedError ? <li>{'نژاد: ' + breedError}</li> : null}
                        {nameError ? <li>
                          <a
                            className="hz-link"
                            href="#step-1-name"
                            onClick={(event) => {
                              event.preventDefault();
                              (event.currentTarget.closest('form')?.elements.namedItem('name') as HTMLInputElement | null)?.focus();
                            }}
                          >
                            {'نام حیوان: ' + nameError}
                          </a>
                        </li> : null}
                      </ul>
                    </div>
                  </div>
                ) : null}
                <TextField
                  label="نام حیوان"
                  hint="همان نامی که در برگه ثبتی چاپ می‌شود."
                  name="name"
                  required
                  maxLength={60}
                  defaultValue={animal.name ?? ''}
                  error={nameError ?? undefined}
                  onChange={() => (nameError ? setNameError(null) : undefined)}
                  data-testid="animal-name"
                />
                <Field label="گونه" required hint="در حال حاضر فقط ثبت سگ پشتیبانی می‌شود.">
                  {({ inputId, describedBy }) => (
                    <input
                      id={inputId}
                      aria-describedby={describedBy}
                      value="سگ"
                      readOnly
                      disabled
                      className="hz-input"
                    />
                  )}
                </Field>
                <BreedPicker breeds={breeds} defaultValue={animal.breedId} required testId="animal-breed" />
                <StickyActionBar label="کنش‌های مرحله" context={stepContext(1)}>
                  <Button size="lg" type="submit" disabled={savePending} data-testid="step-1-continue">
                    ادامه
                  </Button>
                </StickyActionBar>
              </form>
            </Card>
          ) : null}

          {step === 2 ? (
            <Card>
              <StepHead step={2} />
              <form action={save} className="space-y-lg" data-testid="step-2">
                <input type="hidden" name="animalId" value={animal.id} />
                <input type="hidden" name="step" value="3" />
                <fieldset className="hz-fieldset" aria-describedby="animal-sex-hint">
                  <legend className="hz-field__label">
                    جنسیت
                    <span className="hz-field__req" aria-hidden="true">
                      *
                    </span>
                  </legend>
                  <div className="hz-choice-group hz-choice-group--inline">
                    {(
                      [
                        ['MALE', 'نر'],
                        ['FEMALE', 'ماده'],
                      ] as const
                    ).map(([value, label]) => (
                      <label key={value} className="hz-radio">
                        <input
                          type="radio"
                          name="sex"
                          value={value}
                          defaultChecked={animal.sex === value}
                          data-testid={'sex-' + value}
                        />
                        <span className="hz-radio__text">
                          <span>{label}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="hz-field__hint" id="animal-sex-hint">
                    جنس در برگه ثبتی چاپ می‌شود.
                  </div>
                </fieldset>
                <TextField
                  label="تاریخ تولد"
                  name="birthDate"
                  type="date"
                  required
                  ltr
                  defaultValue={animal.birthDate ?? ''}
                  data-testid="animal-birth-date"
                />
                <label className="hz-check">
                  <input
                    type="checkbox"
                    name="birthDateApproximate"
                    defaultChecked={animal.birthDateApproximate}
                    data-testid="birth-approximate"
                  />
                  <span className="hz-check__text">
                    <span className="hz-check__label">تاریخ تولد تقریبی است</span>
                  </span>
                </label>
                <StickyActionBar label="کنش‌های مرحله" context={stepContext(2)}>
                  <Button size="lg" type="submit" disabled={savePending} data-testid="step-2-continue">
                    ادامه
                  </Button>
                  <Button size="lg" tone="secondary" type="button" onClick={back}>
                    مرحله قبل
                  </Button>
                </StickyActionBar>
              </form>
            </Card>
          ) : null}

          {step === 3 ? (
            <Card>
              <StepHead step={3} />
              <form action={save} className="space-y-lg" data-testid="step-3">
                <input type="hidden" name="animalId" value={animal.id} />
                <input type="hidden" name="step" value="4" />
                <TextField label="رنگ" name="color" defaultValue={animal.color ?? ''} data-testid="animal-color" />
                <TextField
                  label="نشانه‌های ظاهری"
                  name="markings"
                  hint="مواردی را بنویسید که در تشخیص حیوان کمک می‌کنند."
                  defaultValue={animal.markings ?? ''}
                  data-testid="animal-markings"
                />
                <Alert tone="info" title="این اطلاعات اعلامی است">
                  رنگ و نشانه‌های ظاهری اینجا اختیاری است و اظهار شما ثبت می‌شود. در مراجعه، دامپزشک معتمد همین‌ها را با
                  دیدن حیوان تکمیل یا اصلاح می‌کند و از آن پس رسمی و غیرقابل‌تغییر می‌شوند.
                </Alert>
                <StickyActionBar label="کنش‌های مرحله" context={stepContext(3)}>
                  <Button size="lg" type="submit" disabled={savePending} data-testid="step-3-continue">
                    ادامه
                  </Button>
                  <Button size="lg" tone="secondary" type="button" onClick={back}>
                    مرحله قبل
                  </Button>
                </StickyActionBar>
              </form>
            </Card>
          ) : null}

          {step === 4 ? (
            <Card>
              <StepHead step={4} />
              <Result state={photoState} />
              <form ref={photoForm} action={uploadPhoto} className="space-y-lg" data-testid="step-4">
                <input type="hidden" name="animalId" value={animal.id} />
                <ImageField
                  label="تصویر حیوان"
                  name="photo"
                  accept="image/jpeg,image/png"
                  maxBytes={5 * 1024 * 1024}
                  hint="JPG یا PNG تا ۵ مگابایت. این تصویر خصوصی است."
                  shape="square"
                  testId="animal-photo"
                />
                {animal.photoFileId ? <span className="hz-tag hz-tag--neutral">تصویر ذخیره شده است</span> : null}
                <Button tone="secondary" type="submit" block disabled={photoPending} data-testid="upload-photo" loading={photoPending} loadingLabel="در حال بارگذاری…">
                  بارگذاری تصویر
                </Button>
              </form>
              <div className="mt-lg">
                <StickyActionBar label="کنش‌های مرحله" context={stepContext(4)}>
                  <Button size="lg" type="button" onClick={continueFromPhoto} disabled={photoPending} loading={photoPending && photoThenNext} loadingLabel="در حال ذخیره تصویر…" data-testid="step-4-continue">
                    ادامه
                  </Button>
                  <Button size="lg" tone="secondary" type="button" onClick={back}>
                    مرحله قبل
                  </Button>
                </StickyActionBar>
              </div>
            </Card>
          ) : null}

          {step === 5 ? (
            <Card>
              <StepHead step={5} />
              <form action={save} className="space-y-lg" data-testid="step-5">
                <input type="hidden" name="animalId" value={animal.id} />
                <input type="hidden" name="step" value="6" />
                <fieldset className="hz-fieldset">
                  <legend className="hz-field__label">آیا حیوان در حال حاضر میکروچیپ دارد؟</legend>
                  <div className="hz-choice-group hz-choice-group--inline">
                    {(
                      [
                        ['yes', 'بله'],
                        ['no', 'خیر'],
                      ] as const
                    ).map(([value, label]) => (
                      <label key={value} className="hz-radio">
                        <input
                          type="radio"
                          name="hasMicrochip"
                          value={value}
                          checked={hasMicrochip === (value === 'yes')}
                          onChange={() => setHasMicrochip(value === 'yes')}
                          data-testid={'has-microchip-' + value}
                        />
                        <span className="hz-radio__text">
                          <span>{label}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {hasMicrochip ? (
                  <TextField
                    label="شماره میکروچیپ"
                    name="declaredMicrochipNumber"
                    ltr
                    inputMode="numeric"
                    defaultValue={animal.declaredMicrochipNumber ?? ''}
                    data-testid="declared-microchip"
                  />
                ) : null}
                <Alert tone="warning" title="این شماره هنوز رسمی نیست">
                  شماره میکروچیپ فقط پس از اسکن و تأیید دامپزشک معتمد رسمی می‌شود.
                </Alert>
                <StickyActionBar label="کنش‌های مرحله" context={stepContext(5)}>
                  <Button size="lg" type="submit" disabled={savePending} data-testid="step-5-continue">
                    ادامه
                  </Button>
                  <Button size="lg" tone="secondary" type="button" onClick={back}>
                    مرحله قبل
                  </Button>
                </StickyActionBar>
              </form>
            </Card>
          ) : null}

          {step === 6 ? (
            <div className="space-y-lg">
              <Card>
                <StepHead step={6} />
                <SectionHeader size="sm" title="نوع ثبت حیوان هم‌زیست" />
                {/*
                 * Choosing the kind of record is the whole of this step, so the
                 * choice saves itself. A separate "save" button asked the person to
                 * confirm a radio they had already pressed.
                 */}
                <form
                  ref={originForm}
                  action={save}
                  className="hz-choice-group hz-choice-group--stack mt-lg"
                  data-testid="origin-form"
                >
                  <input type="hidden" name="animalId" value={animal.id} />
                  <input type="hidden" name="step" value="6" />
                  <label className="hz-option hz-option--card">
                    <input
                      type="radio"
                      name="origin"
                      value="G0"
                      checked={origin === 'G0'}
                      onChange={() => {
                        setOrigin('G0');
                        originForm.current?.requestSubmit();
                      }}
                      data-testid="origin-G0"
                    />
                    <span className="hz-option__text">
                      <span className="hz-option__label">حیوان G0 بدون اسناد هویتی</span>
                      <span className="hz-option__desc">
                        برای حیوانی که سند هویتی، شجره‌نامه یا سابقه نسل قابل‌ارائه ندارد.
                      </span>
                    </span>
                  </label>
                  <label className="hz-option hz-option--card">
                    <input
                      type="radio"
                      name="origin"
                      value="INTERNAL_G1PLUS"
                      checked={origin === 'INTERNAL_G1PLUS'}
                      onChange={() => {
                        setOrigin('INTERNAL_G1PLUS');
                        originForm.current?.requestSubmit();
                      }}
                      data-testid="origin-INTERNAL_G1PLUS"
                    />
                    <span className="hz-option__text">
                      <span className="hz-option__label">حیوان G1+ با نسب ثبت‌شده در هم‌زیست</span>
                      <span className="hz-option__desc">
                        کد شجره‌نامه پدر و مادر در هم‌زیست Resolve می‌شود و نسل از همان رکوردها محاسبه می‌شود.
                      </span>
                    </span>
                  </label>
                  <label className="hz-option hz-option--card">
                    <input
                      type="radio"
                      name="origin"
                      value="FOREIGN_PEDIGREE"
                      checked={origin === 'FOREIGN_PEDIGREE'}
                      onChange={() => {
                        setOrigin('FOREIGN_PEDIGREE');
                        originForm.current?.requestSubmit();
                      }}
                      data-testid="origin-FOREIGN_PEDIGREE"
                    />
                    <span className="hz-option__text">
                      <span className="hz-option__label">Export Pedigree — شجره‌نامه صادرشده خارج از هم‌زیست</span>
                      <span className="hz-option__desc">
                        هر دو روی برگه و پشت برگه لازم است و پس از بارگذاری هر دو، پرونده برای بررسی به انجمن می‌رود.
                      </span>
                    </span>
                  </label>
                </form>
              </Card>

              {origin === 'INTERNAL_G1PLUS' ? (
                <Card>
                  <SectionHeader size="sm" title="کدهای شجره‌نامه" />
                  <Result state={lineageState} />
                  <form action={resolveLineage} className="mt-lg space-y-lg" data-testid="lineage-form">
                    <input type="hidden" name="animalId" value={animal.id} />
                    <TextField
                      label="کد شجره‌نامه خود حیوان"
                      name="ownPedigreeCode"
                      ltr
                      defaultValue={animal.ownPedigreeCode ?? ''}
                      data-testid="own-pedigree-code"
                    />
                    <TextField
                      label="کد شجره‌نامه پدر"
                      name="sirePedigreeCode"
                      ltr
                      defaultValue={animal.sirePedigreeCode ?? ''}
                      data-testid="sire-pedigree-code"
                    />
                    <TextField
                      label="کد شجره‌نامه مادر"
                      name="damPedigreeCode"
                      ltr
                      defaultValue={animal.damPedigreeCode ?? ''}
                      data-testid="dam-pedigree-code"
                    />
                    <Button
                      tone="secondary"
                      type="submit"
                      block
                      disabled={lineagePending}
                      data-testid="resolve-lineage"
                      loading={lineagePending}
                      loadingLabel="در حال بررسی…"
                    >
                      بررسی نسب
                    </Button>
                  </form>

                  <p className="mt-lg text-body-sm">
                    نسل محاسبه‌شده: <span data-testid="computed-generation">G{animal.generation}</span>
                  </p>
                  <p className="mt-2xs text-caption text-text-secondary">
                    نسل فقط‌خواندنی است و از رکورد والدین محاسبه می‌شود؛ امکان انتخاب یا افزایش دستی وجود ندارد.
                  </p>

                  {animal.lastLineageState === 'PARENT_MISSING' ? (
                    <form action={registerMissingParentAction} className="mt-lg">
                      <input type="hidden" name="animalId" value={animal.id} />
                      <Button tone="secondary" type="submit" block data-testid="register-missing-parent">
                        ثبت والد گمشده
                      </Button>
                    </form>
                  ) : null}
                </Card>
              ) : null}

              {origin === 'FOREIGN_PEDIGREE' ? (
                <Card>
                  <SectionHeader size="sm" title="Export Pedigree" />
                  <p className="mt-sm text-body-sm text-text-secondary">
                    پس از ثبت حیوان، مدرک را در همان پرونده بارگذاری و برای بررسی انجمن ارسال کنید.
                  </p>
                  <div className="mt-lg">
                    <ButtonLink tone="secondary" href={'/animals/' + animal.id + '/foreign-pedigree'} block>
                      رفتن به بارگذاری مدرک
                    </ButtonLink>
                  </div>
                </Card>
              ) : null}

              <Card>
                <SectionHeader size="sm" title="مرور و ثبت" />
                <p className="mt-sm text-caption text-text-secondary">
                  ثبت اولیه حیوان با صدور برگه ثبتی، شناسه رسمی یا شجره‌نامه یکی نیست.
                </p>
                <Result state={registerState} />
                <form action={register} className="mt-lg">
                  <input type="hidden" name="animalId" value={animal.id} />
                  <StickyActionBar label="کنش‌های مرحله" context={stepContext(6)}>
                    <Button size="lg" type="submit" disabled={registerPending} aria-busy={registerPending || undefined} data-testid="register-animal" loading={registerPending} loadingLabel="در حال ثبت…">
                      ثبت حیوان هم‌زیست
                    </Button>
                    <Button size="lg" tone="secondary" type="button" onClick={back}>
                      مرحله قبل
                    </Button>
                  </StickyActionBar>
                </form>
              </Card>
            </div>
          ) : null}
        </div>

        <aside className="min-w-0 space-y-xl lg:col-span-5" aria-label="خلاصه پیش‌نویس">
          {/* The last step is the review, so the full summary is there on a phone too. */}
          <Card className={step === 6 ? '' : 'hz-show-lg'}>
            <SectionHeader size="sm" title="خلاصه پیش‌نویس" />
            {animal.photoFileId ? <RecordImageFrame {...photo} className="mt-md" /> : null}
            <div className="mt-md">
              {/* The summary is the review: a done step's row offers «ویرایش», which opens that step (KUSR-028); later steps never do. */}
              <KeyValueList
                rows={[
                  { key: 'گونه', value: 'سگ' },
                  {
                    key: 'نژاد',
                    value: withEdit(1, breedFa),
                  },
                  { key: 'نام', value: withEdit(1, animal.name) },
                  {
                    key: 'جنس',
                    value: withEdit(2, animal.sex === 'MALE' ? 'نر' : animal.sex === 'FEMALE' ? 'ماده' : null),
                  },
                  {
                    key: 'تاریخ تولد',
                    value: withEdit(2, animal.birthDate ? formatCivilDateFa(animal.birthDate) + (animal.birthDateApproximate ? ' (تقریبی)' : '') : null),
                  },
                  { key: 'رنگ', value: withEdit(3, animal.color) },
                  { key: 'تصویر', value: withEdit(4, animal.photoFileId ? 'ذخیره شده' : null) },
                  {
                    key: 'میکروچیپ اعلامی',
                    value: withEdit(5, animal.declaredMicrochipNumber ? <bdi dir="ltr">{animal.declaredMicrochipNumber}</bdi> : null),
                  },
                ]}
              />
            </div>
            <p className="mt-md text-caption text-text-secondary">
              هر مرحله جدا ذخیره می‌شود؛ هر وقت برگردید از همین مرحله ادامه می‌دهید.
            </p>
          </Card>
          <Card>
            <SectionHeader size="sm" title="پس از ثبت" />
            <ol className="mt-md list-[persian] space-y-sm ps-xl text-body-sm text-text-secondary">
              <li>حیوان را برای کاشت یا تأیید میکروچیپ و نمونه‌گیری نزد دامپزشک معتمد ببرید.</li>
              <li>پس از تأیید دامپزشک، مشخصات رسمی ثبت می‌شود و برگه ثبتی قابل درخواست است.</li>
              <li data-testid="after-sheet-fee">
                هزینه صدور برگه ثبتی: {sheetFeeFa ? <b className="text-text-primary">{sheetFeeFa}</b> : <UnsetValue />}
              </li>
            </ol>
            <CardFooter>
              <Link href="/veterinarians" className="hz-link hz-link--standalone">
                فهرست دامپزشکان معتمد
                <Icon name="arrowRight" size="xs" mirror />
              </Link>
            </CardFooter>
          </Card>
        </aside>
      </div>
    </div>
  );
}
