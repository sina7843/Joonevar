import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { ADMIN_NAV, OpsShell } from '../../../src/ui/shell.tsx';
import { Panel } from '../../../src/ui/desk.tsx';
import { NavTabs } from '../../../src/ui/nav-tabs.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { ButtonLink } from '../../../src/ui/button.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { db } from '../../../src/db/client.ts';
import { mergeCandidates, mergePair, mergedRecords } from '../../../src/admin/merge.ts';
import { MERGE_KINDS, MERGE_KIND_FA, MERGE_KIND_PATH, isMergeKind, type MergeKind } from '../../../src/admin/merge-model.ts';
import { MergePairForm, MergeTool } from '../../../src/admin/forms.tsx';

export const dynamic = 'force-dynamic';

/**
 * Merging duplicate records — Requirements-Phase-2 §21 (PROMPT-016).
 *
 * A merge here keeps everything: the duplicate row, its history and its public
 * address, which from now on points at the primary record. Nothing is deleted
 * and nothing is moved, so the change can be reviewed afterwards.
 */
export default async function AdminMergePage({ searchParams }: { searchParams: Promise<{ kind?: string; duplicate?: string; primary?: string; done?: string }> }) {
  const guard = await guardRoute('/admin/merge');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const { kind: raw = '', duplicate: duplicateId = '', primary: primaryId = '', done } = await searchParams;
  const kind: MergeKind = isMergeKind(raw) ? raw : 'CENTRE';
  const [options, merged, pair] = await Promise.all([
    mergeCandidates(db(), guard.actor, kind),
    mergedRecords(db(), guard.actor, kind),
    duplicateId && primaryId ? mergePair(db(), guard.actor, kind, primaryId, duplicateId) : null,
  ]);
  const finished = done ? merged.find((row) => row.id === done) : undefined;

  return (
    <OpsShell
      actor={guard.actor}
      title="ادغام رکورد تکراری"
      pathname="/admin/merge"
      nav={ADMIN_NAV}
      meta={
        <p className="hz-page-header__meta">
          <span className="hz-page-header__meta-item">
            رکورد تکراری حذف نمی‌شود: ردیف، تاریخچه و نشانی عمومی‌اش می‌ماند و همان نشانی به رکورد اصلی اشاره می‌کند.
            رکوردی که خودش تکراری ثبت شده دوباره ادغام نمی‌شود تا زنجیره‌ای از هدایت ساخته نشود.
          </span>
        </p>
      }
    >
      {/* DS MergeTool › kind tabs are Tabs (.hz-tabs--sm), not view chips (CMPB-110). */}
      <NavTabs
        label="نوع رکورد"
        dense
        testId="merge-kinds"
        tabs={MERGE_KINDS.map((value) => ({
          key: value,
          href: '/admin/merge?kind=' + value,
          label: MERGE_KIND_FA[value],
          current: value === kind,
          testId: 'merge-kind-' + value,
        }))}
      />

      {finished?.primary ? (
        <div data-testid="merge-done">
          <Alert
            tone="success"
            title="دو رکورد ادغام شد"
            action={
              finished.primary.slug ? (
                <ButtonLink tone="secondary" size="sm" href={MERGE_KIND_PATH[kind] + finished.primary.slug}>
                  مشاهده رکورد اصلی
                </ButtonLink>
              ) : undefined
            }
          >
            {'«' + finished.nameFa + '» به‌عنوان تکراری ثبت شد و نشانی‌اش به «' + finished.primary.nameFa + '» اشاره می‌کند.'}
          </Alert>
        </div>
      ) : null}
      {duplicateId && primaryId && !pair ? (
        <Alert tone="warning" title="این دو رکورد قابل مقایسه نیستند">
          {duplicateId === primaryId ? 'یک رکورد را نمی‌شود با خودش ادغام کرد؛ دو رکورد متفاوت انتخاب کنید.' : 'یکی از دو رکورد پیدا نشد یا پیش‌تر ادغام شده است.'}
        </Alert>
      ) : null}
      {pair ? <MergeTool key={pair.kept.id + pair.duplicate.id + pair.kept.version + pair.duplicate.version} kind={kind} pair={pair} /> : null}

      <div className="hz-desk">
        <Panel title={'انتخاب دو رکورد — ' + MERGE_KIND_FA[kind]}>
          {options.length < 2 ? (
            <EmptyState
              title="برای ادغام دست‌کم دو رکورد لازم است"
              description="در این دایرکتوری هنوز دو رکورد ادغام‌نشده وجود ندارد."
            />
          ) : (
            <MergePairForm key={kind + duplicateId + primaryId} kind={kind} options={options} duplicateId={duplicateId} primaryId={primaryId} />
          )}
        </Panel>

        <Panel title="رکوردهای ادغام‌شده" countNoun="رکورد" count={merged.length.toLocaleString('fa-IR')}>
          {merged.length === 0 ? (
            <EmptyState title="هنوز رکوردی تکراری ثبت نشده است" description="هر ادغام با دلیلش در تاریخچه می‌ماند." />
          ) : (
            <ul className="divide-y divide-border-subtle" data-testid="merged-records">
              {merged.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-sm py-sm" data-testid={'merged-' + row.id}>
                  <span className="text-body-sm">
                    <span className="text-text-secondary">{row.nameFa}</span>
                    {row.primary ? (
                      <>
                        {' ← '}
                        <b className="text-label-sm">{row.primary.nameFa}</b>
                      </>
                    ) : null}
                  </span>
                  {row.primary?.slug ? (
                    <Link href={MERGE_KIND_PATH[kind] + row.primary.slug} className="hz-link hz-link--standalone">
                      رکورد اصلی
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <p className="text-caption text-text-secondary">
            هر ادغام در{' '}
            <Link href="/admin/audit" className="hz-link">
              تاریخچه
            </Link>{' '}
            با مقدار قبلی، دلیل و زمانش ثبت شده است.
          </p>
        </Panel>
      </div>
    </OpsShell>
  );
}
