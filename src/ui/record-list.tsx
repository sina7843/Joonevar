import type { ReactNode } from 'react';
import { FilterChips } from './filter-bar.tsx';
import { Pagination } from './pagination.tsx';
import { hrefWith, param } from './queue-head.tsx';
import { FAMILY_FA, recordView } from './record-list-model.ts';
import type { StatusFamily } from './status-dictionary.ts';
import { OWNER_FA, type ActionOwnerKind } from './status.tsx';

export type RawSearch = Readonly<Record<string, string | string[] | undefined>>;

/**
 * DS P05 «فهرست رکوردهای من»: status-family chips with counts, one page of the
 * rows, and the pages. The rows themselves (DataTable, cards, tiles) are the
 * caller's `children`. Chips appear only when the rows span two families, and
 * the pages only when there is more than one.
 *
 * `name` keeps two lists on one page apart in the URL (`mine-state`, `mine-page`).
 * ponytail: filters in memory after the service's full read, like QueueHead.
 */
export function RecordList<T>({
  path,
  search,
  name,
  label,
  rows,
  familyOf,
  pageSize,
  children,
}: {
  path: string;
  search: RawSearch;
  name?: string;
  /** What the rows are, for the chip group and the pages: «درخواست‌های من». */
  label: string;
  rows: readonly T[];
  familyOf: (row: T) => StatusFamily;
  pageSize?: number;
  children: (items: readonly T[]) => ReactNode;
}) {
  const stateKey = name ? name + '-state' : 'state';
  const pageKey = name ? name + '-page' : 'page';
  const params = Object.fromEntries(Object.entries(search).map(([key, value]) => [key, param(value)]));
  const { families, current, page } = recordView(rows, familyOf, { family: params[stateKey], page: params[pageKey] }, pageSize);
  const chip = (key: StatusFamily | null, text: string, count: number) => ({
    key: key ?? 'all',
    label: text,
    count: count.toLocaleString('fa-IR'),
    current: current === key,
    href: hrefWith(path, params, { [stateKey]: key ?? undefined, [pageKey]: undefined }),
  });
  return (
    <div className="space-y-md">
      {families.length > 1 ? (
        <FilterChips
          label={'وضعیت ' + label}
          testId={(name ?? 'records') + '-filter'}
          chips={[chip(null, 'همه', rows.length), ...families.map((entry) => chip(entry.key, FAMILY_FA[entry.key], entry.count))]}
        />
      ) : null}
      {children(page.items)}
      {page.totalPages > 1 ? (
        <Pagination
          label={'صفحه‌بندی ' + label}
          page={page.page}
          pageSize={page.pageSize}
          total={page.total}
          totalPages={page.totalPages}
          hrefFor={(target) => hrefWith(path, params, { [pageKey]: target > 1 ? String(target) : undefined })}
        />
      ) : null}
    </div>
  );
}

/** «اقدام بعدی با» inside a table cell; «—» when nobody has a move. */
export function OwnerCell({ owner, label }: { owner: ActionOwnerKind | null; label?: string }) {
  if (owner === null) return <>—</>;
  return (
    <span className={owner === 'USER' ? 'hz-owner hz-owner--inline hz-owner--you' : 'hz-owner hz-owner--inline'}>
      <span className="hz-owner__who">{label ?? OWNER_FA[owner]}</span>
    </span>
  );
}
