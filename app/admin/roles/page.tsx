import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { OpsShell, ADMIN_NAV } from '../../../src/ui/shell.tsx';
import { Panel } from '../../../src/ui/desk.tsx';
import { StatusBadge } from '../../../src/ui/status.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { DataTable } from '../../../src/ui/data-table.tsx';
import { db } from '../../../src/db/client.ts';
import { CONTENT_ROLE_FA, contentRoleHolders, type ContentRoleName } from '../../../src/content/roles.ts';
import { marketplaceRoleHolders, MARKETPLACE_ROLE_FA, type MarketplaceRoleName } from '../../../src/marketplace/roles.ts';
import { ContentRoleForm, MarketplaceRoleForm } from './forms.tsx';

export const dynamic = 'force-dynamic';

interface Holder {
  readonly accountId: string;
  readonly role: string;
  readonly mobile: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly status: string;
}

/** One holders register per role family; same columns, its own row test ids. */
function HoldersTable({
  label,
  rows,
  testIdPrefix,
  roleFa,
}: {
  label: string;
  rows: readonly Holder[];
  testIdPrefix: string;
  roleFa: (role: string) => string;
}) {
  return (
    <DataTable
      label={label}
      dense
      rows={rows}
      rowKey={(holder) => holder.accountId + holder.role}
      rowTestId={(holder) => testIdPrefix + holder.mobile + '-' + holder.role}
      columns={[
        {
          key: 'holder',
          header: 'دارنده نقش',
          lead: true,
          cell: (holder) => (
            <div className="hz-case">
              <span className="hz-case__name">
                {holder.firstName ? holder.firstName + ' ' + (holder.lastName ?? '') : 'بدون پروفایل'}
              </span>
              <bdi className="hz-case__sub" dir="ltr">
                {holder.mobile}
              </bdi>
            </div>
          ),
        },
        { key: 'role', header: 'نقش', cell: (holder) => <span className="hz-tag hz-tag--neutral">{roleFa(holder.role)}</span> },
        {
          key: 'status',
          header: 'وضعیت',
          cell: (holder) => <StatusBadge status={holder.status === 'ACTIVE' ? 'ACTIVE' : 'SUSPENDED'} size="sm" />,
        },
      ]}
    />
  );
}

/**
 * Content roles — P2-D11 (PROMPT-004). Granted and suspended here, with a reason, never by any other role.
 * DS P11 entity config: per role family, the change form beside its holders table.
 */
export default async function AdminRolesPage() {
  const guard = await guardRoute('/admin/roles');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const [holders, marketHolders] = await Promise.all([
    contentRoleHolders(db(), guard.actor),
    marketplaceRoleHolders(db(), guard.actor),
  ]);

  return (
    <OpsShell
      actor={guard.actor}
      title="نقش‌های محتوا"
      pathname="/admin/roles"
      nav={ADMIN_NAV}
      meta={
        <p className="hz-page-header__meta">
          <span className="hz-page-header__meta-item">{holders.length.toLocaleString('fa-IR') + ' نقش محتوا'}</span>
          <span className="hz-page-header__meta-item">{marketHolders.length.toLocaleString('fa-IR') + ' نقش بازار'}</span>
          <span className="hz-page-header__meta-item">هر تغییر با دلیل در تاریخچه می‌ماند</span>
        </p>
      }
    >
      <div className="grid items-start gap-lg lg:grid-cols-2">
        <ContentRoleForm />
        <Panel title="نویسندگان و ادمین‌های محتوا" countNoun="نفر" count={holders.length.toLocaleString('fa-IR')}>
          {holders.length === 0 ? (
            <EmptyState title="هنوز نقشی داده نشده است" description="با فرم کنار این فهرست نقش نویسنده یا ادمین محتوا را فعال کنید." />
          ) : (
            <div data-testid="content-role-holders">
              <HoldersTable
                label="نویسندگان و ادمین‌های محتوا"
                rows={holders}
                testIdPrefix="role-holder-"
                roleFa={(role) => CONTENT_ROLE_FA[role as ContentRoleName]}
              />
            </div>
          )}
        </Panel>
      </div>

      <div className="grid items-start gap-lg lg:grid-cols-2">
        <MarketplaceRoleForm />
        <Panel title="نقش‌های عملیاتی بازار و فروشگاه" countNoun="نفر" count={marketHolders.length.toLocaleString('fa-IR')}>
          {marketHolders.length === 0 ? (
            <EmptyState title="هنوز نقشی داده نشده است" description="با فرم کنار این فهرست یکی از شش نقش عملیاتی بازار را فعال کنید." />
          ) : (
            <div data-testid="marketplace-role-holders">
              <HoldersTable
                label="نقش‌های عملیاتی بازار و فروشگاه"
                rows={marketHolders}
                testIdPrefix="market-role-holder-"
                roleFa={(role) => MARKETPLACE_ROLE_FA[role as MarketplaceRoleName]}
              />
            </div>
          )}
        </Panel>
      </div>
    </OpsShell>
  );
}
