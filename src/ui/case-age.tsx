import { cache } from 'react';
import { db } from '../db/client.ts';
import { ageState, reviewClock } from '../operations/service.ts';
import { Icon } from './icon.tsx';
import type { ActionOwnerKind } from './status.tsx';

/** One read of the «مهلت‌ها» thresholds per request, however many rows ask. */
const clock = cache(() => reviewClock(db()));

/**
 * Case age — DS `hz-age` (P09 › Overdue, RTO-015): whole days, amber near the
 * review deadline and red past it. Thresholds are managed settings, so an unset
 * one colours nothing; a case waiting on the applicant is not on our clock and
 * is never coloured.
 */
export async function CaseAge({
  days,
  owner,
  prefix = '',
  suffix = ' روز',
  icon = true,
}: {
  days: number;
  owner?: ActionOwnerKind | null;
  prefix?: string;
  suffix?: string;
  icon?: boolean;
}) {
  const ours = owner !== 'USER' && owner !== 'COUNTERPARTY';
  const tone = ours ? ageState(days, await clock()) : undefined;
  return (
    <span className={tone ? 'hz-age hz-age--' + tone : 'hz-age'} title={tone === 'overdue' ? 'از مهلت بررسی گذشته' : tone === 'late' ? 'نزدیک به مهلت بررسی' : undefined}>
      {icon ? <Icon name="clock" size="xs" /> : null}
      {prefix + days.toLocaleString('fa-IR') + suffix}
      {tone === 'overdue' ? <span className="hz-visually-hidden">، از مهلت بررسی گذشته</span> : null}
    </span>
  );
}
