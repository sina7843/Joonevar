import Link from 'next/link';
import { guardRoute } from '../../../../src/authz/guard.ts';
import { AccessDenied } from '../../../../src/ui/access-denied.tsx';
import { OpsShell, ADMIN_NAV } from '../../../../src/ui/shell.tsx';
import { Alert } from '../../../../src/ui/alert.tsx';
import { Panel } from '../../../../src/ui/desk.tsx';
import { EmptyState } from '../../../../src/ui/states.tsx';
import { StatusBadge } from '../../../../src/ui/status.tsx';
import { DataTable } from '../../../../src/ui/data-table.tsx';
import { db } from '../../../../src/db/client.ts';
import { breedRegistry } from '../../../../src/operations/service.ts';
import { AddBreedForm, BreedStateForm } from '../forms.tsx';

export const dynamic = 'force-dynamic';

/**
 * The breed register — §21.4 (reference lists) — DS P11: an item without a
 * lifecycle, so a plain DataTable (restacked as cards below 768) under the add
 * form.
 *
 * Adding a breed is managed data rather than a deployment. Retiring one keeps
 * every animal already recorded with it exactly as it is; it only stops being
 * offered for new records.
 */
export default async function AdminBreedsPage() {
  const guard = await guardRoute('/admin/breeds');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const rows = await breedRegistry(db(), guard.actor);
  const active = rows.filter((row) => row.isActive).length;

  return (
    <OpsShell
      actor={guard.actor}
      title="نژادها"
      pathname="/admin/breeds"
      nav={ADMIN_NAV}
      meta={
        <p className="hz-page-header__meta">
          <span className="hz-page-header__meta-item">{rows.length.toLocaleString('fa-IR') + ' نژاد در فهرست مرجع'}</span>
          <span className="hz-page-header__meta-item">{active.toLocaleString('fa-IR') + ' فعال در انتخاب‌های فرم'}</span>
        </p>
      }
    >
      <Alert tone="info" title="کنارگذاشتن یک نژاد، پرونده‌های ثبت‌شده را تغییر نمی‌دهد">
        <span data-testid="breeds-note">
          نژاد کنارگذاشته‌شده فقط در انتخاب‌های جدید دیده نمی‌شود؛ حیوان‌هایی که با آن ثبت شده‌اند دست‌نخورده
          می‌مانند و هر تغییر با Actor، زمان و مقدار قبلی ثبت می‌شود.
        </span>
      </Alert>

      <AddBreedForm />

      <Panel title="فهرست مرجع نژادها" countNoun="نژاد" count={rows.length.toLocaleString('fa-IR')}>
        {rows.length === 0 ? (
          <EmptyState title="هنوز نژادی ثبت نشده است" description="نخستین نژاد را با فرم بالا به فهرست مرجع اضافه کنید." />
        ) : (
          <div data-testid="breed-list">
            <DataTable
              label="فهرست مرجع نژادها"
              dense
              rows={rows}
              rowKey={(row) => row.id}
              rowTestId={(row) => 'breed-' + row.nameEn}
              columns={[
                {
                  key: 'breed',
                  header: 'نژاد',
                  lead: true,
                  cell: (row) => (
                    <div className="hz-case">
                      <Link href={'/admin/breeds/' + row.id} className="hz-case__name" data-testid={'edit-breed-' + row.nameEn}>
                        {row.nameFa}
                        <span className="hz-visually-hidden"> — ویرایش پرونده نژاد</span>
                      </Link>
                      <bdi className="hz-case__sub" dir="ltr">
                        {row.nameEn}
                      </bdi>
                    </div>
                  ),
                },
                {
                  key: 'state',
                  header: 'انتخاب در فرم‌ها',
                  cell: (row) => (
                    <span data-testid={'breed-state-' + row.nameEn} data-status={row.isActive ? 'ACTIVE' : 'INACTIVE'}>
                      <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} size="sm" />
                    </span>
                  ),
                },
                {
                  key: 'profile',
                  header: 'صفحه عمومی',
                  /* Two independent axes: offered in forms, and whether a public page exists (DEC-0155). */
                  cell: (row) => (
                    <span className="flex flex-wrap gap-xs">
                      <span data-testid={'breed-profile-' + row.nameEn} data-status={row.profileStatus}>
                        <StatusBadge status={row.profileStatus} size="sm" />
                      </span>
                      {row.mergedIntoBreedId ? <span className="hz-tag hz-tag--neutral">تکراری</span> : null}
                    </span>
                  ),
                },
                {
                  key: 'action',
                  header: 'کنش',
                  cell: (row) => <BreedStateForm breedId={row.id} active={row.isActive} version={row.version} suffix={row.nameEn} />,
                },
              ]}
            />
          </div>
        )}
      </Panel>
    </OpsShell>
  );
}
