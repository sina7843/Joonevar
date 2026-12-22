'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Alert } from '../../../src/ui/alert.tsx';
import { Button, ButtonLink } from '../../../src/ui/button.tsx';
import { Field } from '../../../src/ui/field.tsx';
import { InlineMessage } from '../../../src/ui/inline-message.tsx';
import { KeyValueList } from '../../../src/ui/key-value.tsx';
import { SectionHeader } from '../../../src/ui/section-header.tsx';
import { Identifier } from '../../../src/ui/status.tsx';
import { deskChipReadAction, type ChipReadState, type ChipReadView } from '../actions.ts';
import { CheckInForm } from './check-in-form.tsx';

type Mode = 'CODE' | 'CHIP';
const NO_READS: ChipReadState = { reads: [] };

/**
 * The K12 desk (KUSR-034, KUSR-035): «کد مراجعه | تراشه‌خوان». The code admits;
 * a chip read only finds this vet's own open visit.
 */
export function CheckInDesk({ locations }: { locations: ReadonlyArray<{ id: string; nameFa: string }> }) {
  const [mode, setMode] = useState<Mode>('CODE');
  return (
    <div className="space-y-lg">
      <div className="hz-segmented" role="group" aria-label="روش پذیرش">
        {(
          [
            ['CODE', 'کد مراجعه'],
            ['CHIP', 'تراشه‌خوان'],
          ] as const
        ).map(([key, label]) => (
          <button key={key} type="button" className="hz-segmented__item" aria-pressed={mode === key} onClick={() => setMode(key)} data-testid={'check-in-mode-' + key}>
            {label}
          </button>
        ))}
      </div>
      {/* Both stay mounted, so switching never loses a result or a half-typed code. */}
      <div hidden={mode !== 'CODE'}>
        <CheckInForm locations={locations} />
      </div>
      <div hidden={mode !== 'CHIP'}>
        <ChipReader onUseCode={() => setMode('CODE')} />
      </div>
    </div>
  );
}

function ChipReader({ onUseCode }: { onUseCode: () => void }) {
  const [state, submit, pending] = useActionState(deskChipReadAction, NO_READS);
  const [latest, previous] = state.reads;
  return (
    <div className="space-y-lg">
      <section className="hz-card space-y-lg" aria-labelledby="chip-read-title">
        <SectionHeader size="sm" id="chip-read-title" title="خواندن تراشه" />
        <form action={submit} className="space-y-lg" data-testid="chip-read-form">
          <Field label="شماره میکروچیپ" required hint="۱۵ رقم. تراشه‌خوان شماره را مثل صفحه‌کلید وارد می‌کند؛ می‌توانید آن را دستی هم بنویسید." error={state.error}>
            {({ inputId, describedBy, invalid }) => (
              <input
                id={inputId}
                name="number"
                className="hz-input hz-input--ltr hz-input--digits"
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                required
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                data-testid="chip-number"
              />
            )}
          </Field>
          <Button type="submit" tone="secondary" size="lg" loading={pending} disabled={pending} loadingLabel="در حال جستجو…" data-testid="chip-search">
            جستجو
          </Button>
        </form>
      </section>
      <div aria-live="polite" className="space-y-lg">
        {latest ? <ChipResult read={latest} title="آخرین خواندن" onUseCode={onUseCode} testId="chip-latest" /> : null}
        {previous ? <ChipResult read={previous} title="خواندن قبلی" onUseCode={onUseCode} testId="chip-previous" /> : null}
      </div>
    </div>
  );
}

function ChipResult({ read, title, onUseCode, testId }: { read: ChipReadView; title: string; onUseCode: () => void; testId: string }) {
  return (
    <section className="hz-card space-y-md" data-testid={testId}>
      <SectionHeader size="sm" title={title} />
      <InlineMessage tone={read.kind === 'ADMITTED' ? 'success' : 'warning'}>
        {(read.kind === 'ADMITTED' ? 'پرونده باز شما پیدا شد' : read.kind === 'NEEDS_CODE' ? 'منتظر کد مراجعه' : 'پیدا نشد') + '، خوانده‌شده ساعت ' + read.atFa}
      </InlineMessage>
      <Identifier value={read.number} />
      {read.kind === 'ADMITTED' && read.requestId ? (
        <>
          <KeyValueList
            rows={[
              { key: 'حیوان', value: read.animalFa },
              { key: 'شناسه حیوان', value: read.petId ? <Identifier value={read.petId} /> : null },
              { key: 'خدمت', value: read.serviceFa },
            ]}
          />
          <ButtonLink href={'/vet/requests/' + read.requestId}>ادامه پرونده این حیوان</ButtonLink>
        </>
      ) : read.kind === 'NEEDS_CODE' ? (
        <Alert
          tone="info"
          title="این حیوان نزد شما درخواست باز دارد"
          action={
            <Button type="button" size="sm" onClick={onUseCode}>
              پذیرش با کد مراجعه
            </Button>
          }
        >
          کد مراجعه اجازه مالک برای پذیرش است. پس از وارد کردن آن، مشخصات حیوان نمایش داده می‌شود.
        </Alert>
      ) : (
        <Alert
          tone="warning"
          title="این شماره در درخواست‌های باز شما نیست"
          action={
            <Button type="button" size="sm" onClick={onUseCode}>
              پذیرش با کد مراجعه
            </Button>
          }
        >
          <ol className="list-decimal ps-lg">
            <li>تراشه را دوباره بخوانید و ۱۵ رقم را بررسی کنید.</li>
            <li>اگر حیوان کد مراجعه دارد، با همان کد پذیرش کنید.</li>
            <li>
              اگر تراشه هنوز در همزیست ثبت نشده، مالک باید حیوان را ثبت کند و درخواست مراجعه بگیرد.{' '}
              <Link className="hz-link" href="/guides">
                راهنمای سامانه
              </Link>
            </li>
          </ol>
        </Alert>
      )}
    </section>
  );
}
