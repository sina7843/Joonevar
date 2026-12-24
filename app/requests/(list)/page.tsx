import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { ButtonLink } from '../../../src/ui/button.tsx';
import { PageHeader } from '../../../src/ui/section-header.tsx';
import { DataTable } from '../../../src/ui/data-table.tsx';
import { Countdown } from '../../../src/ui/countdown.tsx';
import { OwnerCell, RecordList, type RawSearch } from '../../../src/ui/record-list.tsx';
import { familyOfRow } from '../../../src/ui/record-list-model.ts';
import { RequestStatusBadge } from '../status-badges.tsx';
import { db } from '../../../src/db/client.ts';
import { myCases } from '../../../src/cases/mine.ts';

export const dynamic = 'force-dynamic';

/**
 * Every case of this account (§8, §11.2) — P05: status chips, one DataTable
 * restacked as cards below 768, and pages. Visits, sheet and pedigree orders,
 * genetics receipts, permits, the kennel, foreign pedigrees and appeals, the
 * person's own moves first and then the nearest deadline (KUSR-050).
 *
 * One link per row (the title) reopens the same case on its own route.
 */
export default async function RequestsPage({ searchParams }: { searchParams: Promise<RawSearch> }) {
  const guard = await guardRoute('/requests');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const [rows, search] = await Promise.all([myCases(db(), guard.actor), searchParams]);
  const yours = rows.filter((row) => row.owner === 'USER').length;

  return (
    <PublicShell
      actor={guard.actor}
      title="درخواست‌ها"
      pathname="/requests"
      header={
        <PageHeader
          title="درخواست‌ها"
          meta={
            rows.length > 0
              ? [
                  rows.length.toLocaleString('fa-IR') + ' درخواست',
                  yours > 0 ? yours.toLocaleString('fa-IR') + ' منتظر اقدام شما' : null,
                ].filter(Boolean)
              : undefined
          }
          actions={
            <ButtonLink href="/requests/new" iconStart="plus" data-testid="start-visit-request">
              درخواست مراجعه جدید
            </ButtonLink>
          }
        />
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          icon="clipboardText"
          title="هنوز درخواستی ثبت نکرده‌اید"
          description="هر درخواست برای یک حیوان است. پس از ثبت حیوان، درخواست‌های مراجعه، برگه ثبتی، شجره‌نامه و مجوز اینجا دیده می‌شوند."
          action={
            <ButtonLink tone="secondary" href="/animals/new" iconStart="plus">
              ثبت حیوان
            </ButtonLink>
          }
        />
      ) : (
        <RecordList path="/requests" search={search} label="درخواست‌ها" rows={rows} familyOf={(row) => familyOfRow(row.status, row.owner)}>
          {(items) => (
            <div data-testid="request-list">
              <DataTable
                label="درخواست‌های من"
                rows={items}
                rowKey={(row) => row.key}
                columns={[
                  {
                    key: 'request',
                    header: 'درخواست',
                    lead: true,
                    cell: (row) => (
                      <div className="hz-case">
                        <Link className="hz-case__name" href={row.href}>
                          {row.titleFa}
                        </Link>
                        <span className="hz-case__sub">{row.subjectFa}</span>
                      </div>
                    ),
                  },
                  {
                    key: 'code',
                    header: 'کد پیگیری',
                    cell: (row) =>
                      row.code ? (
                        <bdi className="hz-id" dir="ltr" data-testid="identifier">
                          {row.code}
                        </bdi>
                      ) : (
                        '—'
                      ),
                  },
                  { key: 'status', header: 'وضعیت', cell: (row) => <RequestStatusBadge size="sm" status={row.status} /> },
                  { key: 'owner', header: 'اقدام بعدی با', cell: (row) => <OwnerCell owner={row.owner} /> },
                  { key: 'deadline', header: 'مهلت', cell: (row) => (row.deadline ? <Countdown deadline={row.deadline} /> : '—') },
                ]}
              />
            </div>
          )}
        </RecordList>
      )}
    </PublicShell>
  );
}
