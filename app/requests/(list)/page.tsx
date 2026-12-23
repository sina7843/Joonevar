import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { ButtonLink } from '../../../src/ui/button.tsx';
import { PageHeader } from '../../../src/ui/section-header.tsx';
import { DataTable } from '../../../src/ui/data-table.tsx';
import { RequestStatusBadge } from '../status-badges.tsx';
import { db } from '../../../src/db/client.ts';
import { listOwnerRequests } from '../../../src/vets/visits.ts';
import { SERVICE_TYPE_FA } from '../../../src/domain/referral.ts';
import { formatCivilDateFa } from '../../../src/domain/calendar.ts';

export const dynamic = 'force-dynamic';

/**
 * Active requests (§8, §11.2) — P05 DataTable, restacked as cards below 768.
 *
 * Each row carries its own status, animal, deadline and a link that reopens the
 * same case — the group the animals were created in never becomes the unit of
 * action. One link per row (the title), so a row is never two destinations.
 */
export default async function RequestsPage() {
  const guard = await guardRoute('/requests');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const rows = await listOwnerRequests(db(), guard.actor);
  const yours = rows.filter((row) => row.request.status === 'ACTIVE').length;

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
                  yours > 0 ? yours.toLocaleString('fa-IR') + ' منتظر مراجعه شما' : null,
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
          title="درخواستی ثبت نشده است"
          description="درخواست مراجعه، صدور سند و بررسی‌ها پس از ایجاد، همراه وضعیت و مهلت معتبر در این فهرست دیده می‌شوند."
        />
      ) : (
        <div data-testid="request-list">
          <DataTable
            label="درخواست‌های من"
            rows={rows}
            rowKey={(row) => row.request.id}
            columns={[
              {
                key: 'request',
                header: 'درخواست',
                lead: true,
                cell: (row) => (
                  <div className="hz-case">
                    <Link className="hz-case__name" href={'/requests/' + row.request.id}>
                      {SERVICE_TYPE_FA[row.request.serviceType]}
                    </Link>
                    <span className="hz-case__sub">حیوان: {row.animalName ?? 'بدون نام'}</span>
                  </div>
                ),
              },
              {
                key: 'code',
                header: 'کد مراجعه',
                cell: (row) =>
                  row.referral ? (
                    <bdi className="hz-id" dir="ltr" data-testid="identifier">
                      {row.referral.code}
                    </bdi>
                  ) : (
                    '—'
                  ),
              },
              {
                key: 'status',
                header: 'وضعیت',
                cell: (row) => <RequestStatusBadge size="sm" status={row.expired ? 'EXPIRED' : row.request.status} />,
              },
              {
                key: 'owner',
                header: 'اقدام بعدی با',
                cell: (row) => {
                  const owner = row.request.status === 'ACTIVE' ? 'USER' : 'VET';
                  return (
                    <span
                      className={owner === 'USER' ? 'hz-owner hz-owner--inline hz-owner--you' : 'hz-owner hz-owner--inline'}
                    >
                      <span className="hz-owner__who">{owner === 'USER' ? 'شما' : 'دامپزشک معتمد'}</span>
                    </span>
                  );
                },
              },
              {
                key: 'deadline',
                header: 'مهلت مراجعه',
                cell: (row) =>
                  row.referral ? formatCivilDateFa(row.referral.expiresAt.toISOString().slice(0, 10)) : '—',
              },
            ]}
          />
        </div>
      )}
    </PublicShell>
  );
}
