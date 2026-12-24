import { DEFAULT_PAGE_SIZE, type Page } from '../domain/pagination.ts';
import { statusOf, type StatusFamily } from './status-dictionary.ts';

/** P05 chips, in the order the pattern names them. */
export const FAMILY_FA: Readonly<Record<StatusFamily, string>> = {
  action: 'نیازمند اقدام شما',
  waiting: 'در انتظار دیگران',
  draft: 'پیش‌نویس',
  done: 'انجام‌شده',
  blocked: 'ردشده یا متوقف',
  closed: 'بسته',
};
export const FAMILY_ORDER = Object.keys(FAMILY_FA) as readonly StatusFamily[];

/**
 * The chip one row belongs to. The next actor decides when the page knows it
 * (`owner`): the dictionary's family alone cannot say whose move «در انتظار
 * پرداخت» is. `null` means nobody: such a row is never «نیازمند اقدام شما».
 */
export function familyOfRow(status: string, owner?: string | null): StatusFamily {
  const family = statusOf(status)?.family ?? 'waiting';
  if (family === 'draft') return 'draft';
  if (owner === 'USER') return 'action';
  if (owner) return 'waiting';
  return owner === null && (family === 'action' || family === 'waiting') ? 'closed' : family;
}

export interface RecordView<T> {
  /** Families that have rows, with their counts; the filter never offers an empty one. */
  readonly families: readonly { readonly key: StatusFamily; readonly count: number }[];
  /** The chosen family, or null for «همه». An unknown or empty family in the URL is «همه». */
  readonly current: StatusFamily | null;
  readonly page: Page<T>;
}

/** One page of a member's own records: the user's own moves first, then the service's order. */
export function recordView<T>(
  rows: readonly T[],
  familyOf: (row: T) => StatusFamily,
  asked: { readonly family?: string; readonly page?: string },
  pageSize = DEFAULT_PAGE_SIZE,
): RecordView<T> {
  const tagged = rows.map((row) => ({ row, family: familyOf(row) }));
  const families = FAMILY_ORDER.map((key) => ({ key, count: tagged.filter((entry) => entry.family === key).length })).filter((entry) => entry.count > 0);
  const current = families.find((entry) => entry.key === asked.family)?.key ?? null;
  const shown = tagged
    .filter((entry) => current === null || entry.family === current)
    .sort((a, b) => Number(b.family === 'action') - Number(a.family === 'action'))
    .map((entry) => entry.row);
  const totalPages = Math.ceil(shown.length / pageSize);
  const number = Number(asked.page);
  const page = Number.isInteger(number) && number >= 1 ? Math.min(number, Math.max(totalPages, 1)) : 1;
  return { families, current, page: { items: shown.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: shown.length, totalPages } };
}
