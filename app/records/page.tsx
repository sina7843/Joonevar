import Link from 'next/link';
import { guardRoute } from '../../src/authz/guard.ts';
import { AccessDenied } from '../../src/ui/access-denied.tsx';
import { PublicShell } from '../../src/ui/shell.tsx';
import { Button, ButtonLink } from '../../src/ui/button.tsx';
import { EmptyState } from '../../src/ui/states.tsx';
import { SearchField } from '../../src/ui/search-field.tsx';
import { SectionHeader } from '../../src/ui/section-header.tsx';
import { Identifier } from '../../src/ui/status.tsx';
import { db } from '../../src/db/client.ts';
import { searchOwnRecords } from '../../src/search/records.ts';
import { SERVICE_TYPE_FA } from '../../src/domain/referral.ts';
import { RequestStatusBadge } from '../requests/status-badges.tsx';

export const dynamic = 'force-dynamic';

const fa = (n: number) => n.toLocaleString('fa-IR');

/** Where the top bar's «جستجوی حیوان، درخواست یا شناسه» lands: this account's own records only (SHL-002). */
export default async function RecordsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const guard = await guardRoute('/records');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const raw = (await searchParams).q;
  const term = ((Array.isArray(raw) ? raw[0] : raw) ?? '').trim().slice(0, 80);
  const hits = await searchOwnRecords(db(), guard.actor, term);
  const nothing = hits.animals.length === 0 && hits.requests.length === 0;

  return (
    <PublicShell actor={guard.actor} title="جستجو در پرونده‌ها" pathname="/records">
      <form method="get" action="/records" role="search" className="flex gap-sm lg:hidden">
        <SearchField id="records-q" name="q" label="جستجوی حیوان، درخواست یا شناسه" defaultValue={term} className="min-w-0 flex-1" data-testid="records-search" />
        <Button type="submit" tone="secondary">
          جستجو
        </Button>
      </form>
      {term === '' ? (
        <EmptyState title="چه چیزی را پیدا کنیم؟" description="نام حیوان، شناسه PET- یا کد مراجعه HZ- را بنویسید." />
      ) : nothing ? (
        <EmptyState
          title={'چیزی با «' + term + '» پیدا نشد'}
          description="فقط حیوان‌ها و درخواست‌های خود شما جستجو می‌شوند. نام یا شناسه را دوباره بررسی کنید."
          action={
            <ButtonLink tone="secondary" href="/animals">
              حیوان‌های من
            </ButtonLink>
          }
        />
      ) : null}
      {hits.animals.length > 0 ? (
        <section className="hz-card" aria-labelledby="records-animals">
          <SectionHeader size="sm" id="records-animals" title="حیوان‌ها" countNoun="حیوان" count={fa(hits.animals.length)} />
          <ul className="mt-md divide-y divide-border-subtle" data-testid="records-animals">
            {hits.animals.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-sm py-md">
                <Link className="hz-link" href={'/animals/' + row.id}>
                  {[row.name ?? 'بدون نام', row.breedFa].filter(Boolean).join('، ')}
                </Link>
                {row.petId ? <Identifier value={row.petId} /> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {hits.requests.length > 0 ? (
        <section className="hz-card" aria-labelledby="records-requests">
          <SectionHeader size="sm" id="records-requests" title="درخواست‌ها" countNoun="درخواست" count={fa(hits.requests.length)} />
          <ul className="mt-md divide-y divide-border-subtle" data-testid="records-requests">
            {hits.requests.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-sm py-md">
                <Link className="hz-link" href={'/requests/' + row.id}>
                  {SERVICE_TYPE_FA[row.serviceType] + '، ' + (row.animalName ?? 'بدون نام')}
                </Link>
                <span className="flex flex-wrap items-center gap-sm">
                  {row.code ? <Identifier value={row.code} /> : null}
                  <RequestStatusBadge status={row.status} size="sm" />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PublicShell>
  );
}
