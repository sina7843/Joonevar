import Link from 'next/link';
import { guardRoute } from '../../../../src/authz/guard.ts';
import { AccessDenied } from '../../../../src/ui/access-denied.tsx';
import { ADMIN_NAV, OpsShell } from '../../../../src/ui/shell.tsx';
import { Panel } from '../../../../src/ui/desk.tsx';
import { EmptyState } from '../../../../src/ui/states.tsx';
import { StatusBadge } from '../../../../src/ui/status.tsx';
import { DataTable } from '../../../../src/ui/data-table.tsx';
import { db } from '../../../../src/db/client.ts';
import { centreReferenceData, manageableCentres } from '../../../../src/centres/service.ts';
import { CentreCreateForm } from '../../../../src/centres/forms.tsx';

export const dynamic = 'force-dynamic';

/**
 * Centres in the superadmin environment — Requirements-Phase-2 §9, §21 (PROMPT-008).
 * DS P11: the create form, then the register as a DataTable (cards below 768).
 */
export default async function AdminCentresPage() {
  const guard = await guardRoute('/admin/centres');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const [centres, reference] = await Promise.all([manageableCentres(db(), guard.actor), centreReferenceData(db())]);

  const published = centres.filter((row) => row.centre.publicStatus === 'PUBLISHED').length;
  return (
    <OpsShell
      actor={guard.actor}
      title="مراکز دامپزشکی"
      pathname="/admin/centres"
      nav={ADMIN_NAV}
      meta={
        <p className="hz-page-header__meta">
          <span className="hz-page-header__meta-item">{centres.length.toLocaleString('fa-IR') + ' مرکز ثبت‌شده'}</span>
          <span className="hz-page-header__meta-item">{published.toLocaleString('fa-IR') + ' منتشرشده'}</span>
        </p>
      }
    >
      <CentreCreateForm surface="admin" types={reference.types} provinces={reference.provinces} cities={reference.cities} />

      <Panel title="مراکز ثبت‌شده" countNoun="مرکز" count={centres.length.toLocaleString('fa-IR')}>
        {centres.length === 0 ? (
          <EmptyState title="هنوز مرکزی ثبت نشده است" description="با فرم بالا اولین مرکز را ثبت کنید." />
        ) : (
          <div data-testid="centre-list">
            <DataTable
              label="مراکز ثبت‌شده"
              dense
              rows={centres}
              rowKey={(row) => row.centre.id}
              columns={[
                {
                  key: 'centre',
                  header: 'مرکز',
                  lead: true,
                  cell: (row) => (
                    <div className="hz-case">
                      <Link href={'/admin/centres/' + row.centre.id} className="hz-case__name" data-testid={'centre-row-' + row.centre.id}>
                        {row.centre.displayNameFa}
                      </Link>
                      <span className="hz-case__sub">
                        {[row.typeNameFa, row.cityNameFa, row.branchCount > 0 ? row.branchCount.toLocaleString('fa-IR') + ' شعبه' : 'بدون شعبه']
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                  ),
                },
                { key: 'public', header: 'وضعیت صفحه', cell: (row) => <StatusBadge status={row.centre.publicStatus} size="sm" /> },
                { key: 'licence', header: 'مجوز', cell: (row) => <StatusBadge status={row.centre.licenceStatus} size="sm" /> },
                {
                  key: 'owner',
                  header: 'مالک',
                  cell: (row) =>
                    row.centre.ownerAccountId ? (
                      <span className="text-body-sm text-text-secondary">دارای مالک</span>
                    ) : (
                      <span className="hz-tag hz-tag--neutral">بدون مالک</span>
                    ),
                },
              ]}
            />
          </div>
        )}
      </Panel>
    </OpsShell>
  );
}
