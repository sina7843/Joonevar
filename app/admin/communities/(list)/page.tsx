import Link from 'next/link';
import { guardRoute } from '../../../../src/authz/guard.ts';
import { AccessDenied } from '../../../../src/ui/access-denied.tsx';
import { ADMIN_NAV, OpsShell } from '../../../../src/ui/shell.tsx';
import { Panel } from '../../../../src/ui/desk.tsx';
import { EmptyState } from '../../../../src/ui/states.tsx';
import { StatusBadge } from '../../../../src/ui/status.tsx';
import { DataTable } from '../../../../src/ui/data-table.tsx';
import { db } from '../../../../src/db/client.ts';
import { manageableCommunities } from '../../../../src/communities/service.ts';
import { COMMUNITY_KIND_FA, COMMUNITY_SCOPE_FA, type CommunityKind, type CommunityScope } from '../../../../src/communities/model.ts';
import { CommunityCreateForm } from '../../../../src/communities/forms.tsx';

export const dynamic = 'force-dynamic';

/**
 * Associations and clubs in the superadmin environment — §11, §21 (PROMPT-010).
 * DS P11: the create form, then the register as a DataTable (cards below 768).
 */
export default async function AdminCommunitiesPage() {
  const guard = await guardRoute('/admin/communities');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const rows = await manageableCommunities(db(), guard.actor);

  return (
    <OpsShell
      actor={guard.actor}
      title="انجمن و کلاب"
      pathname="/admin/communities"
      nav={ADMIN_NAV}
      meta={
        <p className="hz-page-header__meta">
          <span className="hz-page-header__meta-item">{rows.length.toLocaleString('fa-IR') + ' انجمن و کلاب'}</span>
        </p>
      }
    >
      <CommunityCreateForm surface="admin" />

      <Panel title="انجمن‌ها و کلاب‌ها" countNoun="مورد" count={rows.length.toLocaleString('fa-IR')}>
        {rows.length === 0 ? (
          <EmptyState title="هنوز رکوردی ثبت نشده است" description="با فرم بالا اولین انجمن یا کلاب را ثبت کنید." />
        ) : (
          <div data-testid="community-list">
            <DataTable
              label="انجمن‌ها و کلاب‌ها"
              dense
              rows={rows}
              rowKey={(row) => row.community.id}
              columns={[
                {
                  key: 'name',
                  header: 'نام',
                  lead: true,
                  cell: (row) => (
                    <div className="hz-case">
                      <Link
                        href={'/admin/communities/' + row.community.id}
                        className="hz-case__name"
                        data-testid={'community-row-' + row.community.id}
                      >
                        {row.community.displayNameFa}
                      </Link>
                      <span className="hz-case__sub">
                        {[
                          COMMUNITY_KIND_FA[row.community.kind as CommunityKind],
                          'حوزه ' + COMMUNITY_SCOPE_FA[row.community.scope as CommunityScope],
                          row.cityNameFa ?? row.provinceNameFa,
                          row.eventCount > 0 ? row.eventCount.toLocaleString('fa-IR') + ' رویداد' : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                  ),
                },
                { key: 'public', header: 'وضعیت صفحه', cell: (row) => <StatusBadge status={row.community.publicStatus} size="sm" /> },
                {
                  key: 'posts',
                  header: 'انتشار مطلب',
                  cell: (row) =>
                    row.community.canPublishPosts ? (
                      <span className="hz-tag hz-tag--neutral">ناشر مجاز</span>
                    ) : (
                      <span className="text-body-sm text-text-secondary">—</span>
                    ),
                },
                {
                  key: 'owner',
                  header: 'مالک',
                  cell: (row) =>
                    row.community.ownerAccountId ? (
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
