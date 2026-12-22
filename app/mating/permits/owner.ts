import type { ActionOwnerKind } from '../../../src/ui/status.tsx';

/** Who moves a permit case next, seen by one of its two parties; a closed case names nobody (RTU-011). */
export function permitOwner(permit: { readonly status: string; readonly initiatorAccountId: string }, accountId: string): ActionOwnerKind | null {
  const initiator = permit.initiatorAccountId === accountId;
  if (permit.status === 'ISSUED' || permit.status === 'REJECTED') return null;
  if (permit.status === 'UNDER_REVIEW') return 'ASSOCIATION';
  if (permit.status === 'AWAITING_COUNTERPARTY') return initiator ? 'COUNTERPARTY' : 'USER';
  return initiator ? 'USER' : 'COUNTERPARTY';
}
