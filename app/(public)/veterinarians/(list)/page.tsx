import type { Metadata } from 'next';
import { SortMenu } from '../../../../src/ui/sort-menu.tsx';
import { VetCard } from '../../../../src/public/directory-cards.tsx';
import Link from 'next/link';
import { db } from '../../../../src/db/client.ts';
import { directoryReferenceData, publishedVets, type VetStatusFilter } from '../../../../src/vets/directory.ts';
import { LOCATION_KIND_FA } from '../../../../src/vets/directory-model.ts';
import { buildMetadata } from '../../../../src/seo/metadata.ts';
import { site } from '../../../../src/public/request.ts';
import { Breadcrumbs } from '../../../../src/ui/breadcrumbs.tsx';
import { EmptyState } from '../../../../src/ui/states.tsx';
import { Button, ButtonLink } from '../../../../src/ui/button.tsx';
import { PageHeader } from '../../../../src/ui/section-header.tsx';
import { SearchField } from '../../../../src/ui/search-field.tsx';
import { chipCount, FilterChips } from '../../../../src/ui/filter-bar.tsx';
import { Pagination } from '../../../../src/ui/pagination.tsx';
import { activeFiltersFa, FilterChecks, FilterPanel, FilterSelect } from '../../public-ui.tsx';

const TITLE = 'دامپزشکان';
const DESCRIPTION =
  'فهرست دامپزشکان همزیست با تخصص، گونه‌هایی که می‌پذیرند، استان و شهر محل کار و وضعیت تأیید کد نظام دامپزشکی.';
const CRUMBS = [
  { name: 'خانه', path: '/' },
  { name: 'راهنمای دامپزشکی', path: '/vet-guide' },
  { name: TITLE, path: '/veterinarians' },
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KINDS = ['CLINIC', 'HOSPITAL', 'CENTRE'] as const;

type Key = 'q' | 'specialty' | 'species' | 'province' | 'city' | 'kind' | 'status' | 'sort' | 'page';
const SORTS = [
  { key: 'newest', label: 'جدیدترین' },
  { key: 'trusted', label: 'معتمدها اول' },
  { key: 'name', label: 'نام' },
] as const;
type Search = Partial<Record<Key, string | string[]>>;

const one = (value: string | string[] | undefined): string => ((Array.isArray(value) ? value[0] : value) ?? '').trim();
const many = (value: string | string[] | undefined, pattern: RegExp): string[] =>
  [...new Set((Array.isArray(value) ? value : [value ?? '']).map((entry) => entry.trim()).filter((entry) => pattern.test(entry)))].slice(0, 20);
const fa = (value: number): string => value.toLocaleString('fa-IR');
const matching = (value: string, pattern: RegExp): string | null => (pattern.test(value) ? value : null);

function parseQuery(search: Search) {
  const page = Number(one(search.page));
  const kind = one(search.kind);
  const sort = one(search.sort);
  return {
    term: one(search.q).slice(0, 80),
    specialty: many(search.specialty, /^[A-Z_]{2,40}$/),
    species: matching(one(search.species), /^[A-Z_]{2,20}$/),
    province: matching(one(search.province), /^[a-z-]{2,40}$/),
    cityId: many(search.city, UUID),
    kind: (KINDS as readonly string[]).includes(kind) ? kind : null,
    status: many(search.status, /^(VERIFIED|TRUSTED)$/) as VetStatusFilter[],
    sort: sort === 'newest' || sort === 'name' ? sort : null,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  } as const;
}

export function generateMetadata(): Metadata {
  // Filters and later pages are views of one list and share its canonical (§19).
  return buildMetadata({ title: TITLE, description: DESCRIPTION, path: '/veterinarians' }, site());
}

/** Veterinary directory — Requirements-Phase-2 §7 (PROMPT-006). */
export default async function VeterinariansPage({ searchParams }: { searchParams: Promise<Search> }) {
  const query = parseQuery(await searchParams);
  const [result, reference] = await Promise.all([publishedVets(db(), query), directoryReferenceData(db())]);
  const { origin } = site();
  const filtered = query.term !== '' || [query.species, query.province, query.kind].some(Boolean) || query.specialty.length + query.cityId.length + query.status.length > 0;

  // The whole list state in the URL; a patch replaces one part and goes back to the first page.
  const hrefFor = (page: number, patch: { sort?: string | null; status?: readonly string[] } = {}): string => {
    const params = new URLSearchParams();
    const sort = patch.sort === undefined ? query.sort : patch.sort;
    const pairs: [Key, string | null | readonly string[]][] = [
      ['q', query.term || null],
      ['specialty', query.specialty],
      ['species', query.species],
      ['province', query.province],
      ['city', query.cityId],
      ['kind', query.kind],
      ['status', patch.status ?? query.status],
      ['sort', sort],
    ];
    for (const [key, value] of pairs) for (const entry of value === null ? [] : [value].flat()) params.append(key, entry);
    if (page > 1) params.set('page', String(page));
    const encoded = params.toString();
    return '/veterinarians' + (encoded === '' ? '' : '?' + encoded);
  };
  const sortHref = (sort: string) => hrefFor(1, { sort: sort === 'trusted' ? null : sort });
  const statusHref = (status: string | null) => hrefFor(1, { status: status ? [status] : [] });
  const statusIs = (status: string) => query.status.length === 1 && query.status[0] === status;

  const FORM = 'vet-search-form';
  // A checked value stays in its group even when the other filters leave it at zero.
  const withChecked = (options: ReadonlyArray<{ value: string; label: string; count: number }>, values: readonly string[], nameOf: (value: string) => string | undefined) => [
    ...options,
    ...values.filter((value) => !options.some((option) => option.value === value)).map((value) => ({ value, label: nameOf(value) ?? value, count: 0 })),
  ];

  return (
    <div className="space-y-xl">
      <div className="space-y-md">
        <Breadcrumbs items={CRUMBS} origin={origin} />
        <PageHeader
          title={TITLE}
          // K5 meta line (KPUB-025): what a trusted vet does here, in one sentence.
          meta={['دامپزشک معتمد هویت حیوان را تأیید می‌کند، نمونه می‌گیرد و میکروچیپ را ثبت می‌کند.']}
        />
        <p className="hz-body-sm text-text-secondary">
          دامپزشکی را اینجا پیدا نکردید؟{' '}
          <Link href="/account/suggestions" className="hz-link" data-testid="suggest-vet-link">
            او را به همزیست معرفی کنید
          </Link>
          .
        </p>
      </div>

      <div className="grid gap-xl lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0 space-y-lg lg:col-start-2 lg:row-start-1">
          <form id={FORM} method="get" action="/veterinarians" role="search" className="flex gap-sm" data-testid="vet-search">
            {/* A chosen order survives a new search. */}
            {query.sort ? <input type="hidden" name="sort" value={query.sort} /> : null}
            <SearchField
              id="vet-q"
              name="q"
              label="نام دامپزشک یا محل کار"
              defaultValue={query.term}
              className="min-w-0 flex-1"
              data-testid="vet-filter-q"
            />
            <Button type="submit" tone="secondary" data-testid="vet-search-submit">
              جست‌وجو
            </Button>
          </form>

          <FilterChips
            label="فیلترهای سریع"
            chips={[
              { key: 'all', href: statusHref(null), label: 'همه', current: query.status.length === 0 },
              { key: 'TRUSTED', href: statusHref('TRUSTED'), label: 'معتمد همزیست', count: chipCount(result.facets.status.TRUSTED), current: statusIs('TRUSTED') },
              { key: 'VERIFIED', href: statusHref('VERIFIED'), label: 'کد نظام تأییدشده', count: chipCount(result.facets.status.VERIFIED), current: statusIs('VERIFIED') },
            ]}
          />

          {result.publishedTotal === 0 ? (
            <EmptyState
              title="هنوز پروفایل دامپزشکی منتشر نشده است"
              description="پروفایل هر دامپزشک پس از بررسی اطلاعات و محل کارش در این فهرست منتشر می‌شود."
            />
          ) : result.items.length === 0 ? (
            <EmptyState
              title="دامپزشکی با این جست‌وجو پیدا نشد"
              description={activeFiltersFa([
                query.term,
                query.status.includes('TRUSTED') && 'معتمد همزیست',
                query.status.includes('VERIFIED') && 'کد نظام تأییدشده',
                ...query.specialty.map((code) => reference.specialties.find((row) => row.code === code)?.nameFa),
                reference.species.find((row) => row.code === query.species)?.nameFa,
                reference.provinces.find((row) => row.code === query.province)?.nameFa,
                ...query.cityId.map((id) => reference.cities.find((row) => row.id === id)?.nameFa),
              ])}
              action={
                <ButtonLink tone="secondary" href="/veterinarians">
                  نمایش همه دامپزشکان
                </ButtonLink>
              }
            />
          ) : (
            <section aria-labelledby="vet-results-title" className="space-y-lg">
              <div className="flex flex-wrap items-center justify-between gap-md">
                <h2 id="vet-results-title" className="hz-body-sm text-text-secondary" aria-live="polite" data-testid="vet-count">
                  {/* K5: «۷ دامپزشک، ۴ معتمد» (KPUB-023). */}
                  {fa(result.total) + ' دامپزشک' + (filtered ? ' با این فیلترها' : '') + (result.trustedTotal > 0 ? '، ' + fa(result.trustedTotal) + ' معتمد' : '')}
                </h2>
                <SortMenu
                  label="مرتب‌سازی دامپزشکان"
                  testId="vet-sort"
                  options={SORTS.map((option) => ({
                    key: option.key,
                    label: option.label,
                    href: sortHref(option.key),
                    current: (query.sort ?? 'trusted') === option.key,
                  }))}
                />
              </div>
              <ul className="grid gap-s20 md:grid-cols-2" data-testid="vet-results">
                {result.items.map((vet) => (
                  <li key={vet.slug}>
                    <VetCard vet={vet} testId={'vet-card-' + vet.slug} />
                  </li>
                ))}
              </ul>

              <Pagination
                page={result.page}
                pageSize={result.pageSize}
                total={result.total}
                totalPages={result.totalPages}
                hrefFor={hrefFor}
                label="صفحه‌بندی دامپزشکان"
              />
            </section>
          )}
        </div>

        <aside aria-label="فیلترهای دامپزشکان" className="order-first min-w-0 lg:order-none lg:col-start-1 lg:row-start-1">
          <FilterPanel
            clearHref="/veterinarians"
            active={filtered}
            formId={FORM}
          >
            <FilterChecks
              name="status"
              legend="اعتبار"
              form={FORM}
              testId="vet-filter-status"
              values={query.status}
              options={[
                { value: 'TRUSTED', label: 'فقط دامپزشکان معتمد', count: result.facets.status.TRUSTED },
                { value: 'VERIFIED', label: 'کد نظام تأییدشده', count: result.facets.status.VERIFIED },
              ]}
            />
            <FilterChecks
              name="city"
              legend="شهر"
              form={FORM}
              testId="vet-filter-city"
              values={query.cityId}
              options={withChecked(result.facets.cities, query.cityId, (id) => reference.cities.find((c) => c.id === id)?.nameFa)}
            />
            <FilterChecks
              name="specialty"
              legend="تخصص"
              form={FORM}
              testId="vet-filter-specialty"
              values={query.specialty}
              options={withChecked(result.facets.specialties, query.specialty, (code) => reference.specialties.find((entry) => entry.code === code)?.nameFa)}
            />
            <FilterSelect
              id="vet-species"
              form={FORM}
              name="species"
              label="گونه"
              all="همه گونه‌ها"
              value={query.species}
              testId="vet-filter-species"
              options={reference.species.map((s) => ({ value: s.code, label: s.nameFa }))}
            />
            <FilterSelect
              id="vet-province"
              form={FORM}
              name="province"
              label="استان"
              all="همه استان‌ها"
              value={query.province}
              testId="vet-filter-province"
              options={reference.provinces.map((p) => ({ value: p.code, label: p.nameFa }))}
            />
            <FilterSelect
              id="vet-kind"
              form={FORM}
              name="kind"
              label="نوع محل کار"
              all="همه انواع"
              value={query.kind}
              testId="vet-filter-kind"
              options={KINDS.map((kind) => ({ value: kind, label: LOCATION_KIND_FA[kind] }))}
            />
          </FilterPanel>
        </aside>
      </div>
    </div>
  );
}
