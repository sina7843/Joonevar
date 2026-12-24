'use client';

import { useActionState } from 'react';
import { Button, StickyActionBar } from '../../../src/ui/button.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { renewReferralAction, type FormState } from '../actions.ts';

const EMPTY: FormState = {};

export function RenewReferralForm({ requestId }: { requestId: string }) {
  const [state, submit, pending] = useActionState(renewReferralAction, EMPTY);
  return (
    <form action={submit} className="space-y-lg" data-testid="renew-form">
      <input type="hidden" name="requestId" value={requestId} />
      {state.message ? <Alert tone={state.tone === 'success' ? 'success' : 'error'} title={state.message} /> : null}
      {/* K11 phones: the one action stays reachable above the tab bar; from 768 it sits in the aside (KUSR-032). */}
      <StickyActionBar label="اقدام پرونده" context="مهلت کد گذشته است" overTabs>
        <Button type="submit" block disabled={pending} data-testid="renew-referral" loading={pending} loadingLabel="در حال صدور…">
          درخواست کد مراجعه جدید
        </Button>
      </StickyActionBar>
    </form>
  );
}
