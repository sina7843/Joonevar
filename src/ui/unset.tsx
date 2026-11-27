import type { ReactNode } from 'react';

/**
 * DS *UnsetValue*: a setting or an amount nobody has entered yet reads
 * «تعیین‌نشده», never ۰ and never a blank. `actionable` (warning colour) only
 * where the viewer can set it; `note` says why or what it blocks. An empty
 * record field is «—», not this (CMPB-086).
 */
export function UnsetValue({ actionable = false, note, testId }: { actionable?: boolean; note?: ReactNode; testId?: string }) {
  return (
    <span className={actionable ? 'hz-unset hz-unset--action' : 'hz-unset'} data-testid={testId}>
      تعیین‌نشده
      {note ? <span className="hz-unset__note">{note}</span> : null}
    </span>
  );
}

/**
 * «۱۲٬۰۰۰ تومان», or UnsetValue for null — the one money formatter for display
 * (CMPB-085: `Number(null) === 0` is the bug it guards against).
 */
export function formatToman(value: bigint | number | string | null | undefined): ReactNode {
  if (value === null || value === undefined || value === '') return <UnsetValue />;
  const amount = typeof value === 'bigint' ? value : BigInt(String(value));
  return amount.toLocaleString('fa-IR') + ' تومان';
}
