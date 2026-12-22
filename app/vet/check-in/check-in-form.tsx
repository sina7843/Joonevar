'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Card } from '../../../src/ui/card.tsx';
import { Button } from '../../../src/ui/button.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { SelectField, TextField } from '../../../src/ui/field.tsx';
import { checkInAction, type VetFormState } from '../actions.ts';
import { KeyValueList } from '../../../src/ui/key-value.tsx';

const EMPTY: VetFormState = {};

export function CheckInForm({ locations }: { locations: ReadonlyArray<{ id: string; nameFa: string }> }) {
  const [state, submit, pending] = useActionState(checkInAction, EMPTY);

  return (
    <Card>
      <form action={submit} className="space-y-lg" data-testid="check-in-form">
        {state.message ? (
          <Alert tone={state.ok ? 'success' : state.rejection === 'NOT_FOUND' ? 'warning' : 'error'} title={state.message}>
            {state.ok && state.requestId ? (
              <Link href={'/vet/requests/' + state.requestId} className="hz-link" data-testid="open-checked-in-request">
                ادامه پرونده این حیوان
              </Link>
            ) : state.rejection === 'NOT_FOUND' ? (
              // K12 hard state «یافت نشد»: what to do, never whose code it might be (KUSR-035).
              <span data-testid="check-in-not-found">
                کد را دوباره از QR یا برگه مالک بخوانید. اگر باز هم پیدا نشد، از مالک بخواهید کد را در «درخواست‌های من» ببیند یا کد تازه بگیرد.
              </span>
            ) : null}
          </Alert>
        ) : null}
        {state.ok && state.checkedIn ? (
          <div className="hz-card hz-card--subtle" data-testid="check-in-result">
            <KeyValueList
              rows={[
                { key: 'حیوان', value: state.checkedIn.animalFa },
                { key: 'شناسه حیوان', value: state.checkedIn.petId ? <bdi dir="ltr" className="hz-id">{state.checkedIn.petId}</bdi> : null },
                { key: 'خدمت', value: state.checkedIn.serviceFa },
                { key: 'زمینه', value: state.checkedIn.contextFa },
              ]}
            />
          </div>
        ) : null}

        <SelectField
          label="مرکز"
          name="locationId"
          required
          defaultValue={locations[0]?.id ?? ''}
          options={locations.map((l) => ({ value: l.id, label: l.nameFa }))}
          data-testid="check-in-location"
        />
        <TextField
          label="کد مراجعه"
          name="code"
          required
          ltr
          hint="اسکن QR و ورود دستی هر دو همین کد را وارد می‌کنند."
          data-testid="check-in-code"
        />
        <Button type="submit" block disabled={pending} data-testid="submit-check-in" loading={pending} loadingLabel="در حال بررسی…">
          پذیرش
        </Button>
      </form>
    </Card>
  );
}
