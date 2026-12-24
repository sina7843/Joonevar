import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { PageHeader, SectionHeader } from '../../../src/ui/section-header.tsx';
import { DataTable } from '../../../src/ui/data-table.tsx';
import { OwnerCell, RecordList, type RawSearch } from '../../../src/ui/record-list.tsx';
import { familyOfRow } from '../../../src/ui/record-list-model.ts';
import { StatusBadge } from '../../../src/ui/status.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { db } from '../../../src/db/client.ts';
import { sellerListings } from '../../../src/marketplace/listings.ts';
import { sellableAnimals } from '../../../src/marketplace/listing-eligibility.ts';
import { flagEnabled } from '../../../src/marketplace/flags.ts';
import {
  LIVE_LISTING_STATUSES,
  PRICE_MODE_FA,
} from '../../../src/marketplace/listing-model.ts';
import { BlockedAnimalCard, StartListingForm } from './forms.tsx';

export const dynamic = 'force-dynamic';

const fa = (value: number): string => value.toLocaleString('fa-IR');

/**
 * The seller's adverts — PROMPT-003. P05 list.
 *
 * Two lists, deliberately. The adverts that exist, and the animals that cannot
 * be advertised with the reason for each one: a short list with no explanation
 * is the thing that makes a person think the product is broken.
 */
export default async function MyListingsPage({ searchParams }: { searchParams: Promise<RawSearch> }) {
  const guard = await guardRoute('/account/listings');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const { actor } = guard;

  const [listings, animals, marketOpen, creationOpen] = await Promise.all([
    sellerListings(db(), actor),
    sellableAnimals(db(), actor.accountId),
    flagEnabled(db(), 'market.flag.animal_market_enabled'),
    flagEnabled(db(), 'market.flag.animal_listing_creation_enabled'),
  ]);

  const ready = animals.filter((row) => row.eligibility.allowed);
  const blocked = animals.filter((row) => !row.eligibility.allowed);
  // Animals that already carry a live advert: the button is hidden for them,
  // and the partial unique index refuses a second one anyway.
  const listed = new Set(
    listings
      .filter((row) => LIVE_LISTING_STATUSES.includes(row.status))
      .map((row) => row.animalId),
  );
  const drafts = listings.filter((row) => row.status === 'DRAFT').length;
  const search = await searchParams;
  // Only the seller moves these three on; every other status waits for a buyer, a moderator or nobody.
  const ownerOf = (row: (typeof listings)[number]) => (['DRAFT', 'PAUSED', 'EXPIRED'].includes(row.status) ? 'USER' : null);

  return (
    <PublicShell
      actor={actor}
      title="آگهی‌های فروش من"
      pathname="/account/listings"
      header={
        <PageHeader
          title="آگهی‌های فروش من"
          back={{ href: '/dashboard' }}
          meta={[
            ...(listings.length > 0 ? [fa(listings.length) + ' آگهی'] : []),
            ...(drafts > 0 ? [fa(drafts) + ' پیش‌نویس'] : []),
          ]}
        />
      }
    >
      {!marketOpen ? (
        <Alert tone="warning" title="بازار فروش حیوان در حال حاضر بسته است">
          <span data-testid="market-closed">
            آگهی‌های ثبت‌شده حذف نمی‌شوند. تا باز شدن بازار، ثبت و انتشار آگهی تازه ممکن نیست.
          </span>
        </Alert>
      ) : !creationOpen ? (
        <Alert tone="warning" title="ثبت آگهی تازه موقتاً بسته است">
          <span data-testid="creation-closed">آگهی‌های موجود شما دست‌نخورده‌اند.</span>
        </Alert>
      ) : null}

      <section className="space-y-md" aria-labelledby="my-listings-title">
        <SectionHeader id="my-listings-title" title="آگهی‌های من" />
        {listings.length === 0 ? (
          <EmptyState
            icon="megaphoneSimple"
            title="هنوز آگهی‌ای ندارید"
            description="از فهرست پایین، حیوانی را که می‌خواهید بفروشید انتخاب کنید."
          />
        ) : (
          <RecordList path="/account/listings" search={search} label="آگهی‌ها" rows={listings} familyOf={(row) => (row.status === 'RESERVED' ? 'waiting' : familyOfRow(row.status))}>
            {(items) => (
              <div data-testid="my-listings">
                <DataTable
                  label="آگهی‌های من"
                  rows={items}
                  rowKey={(row) => row.id}
                  rowTestId={(row) => 'listing-row-' + row.id}
                  open
                  columns={[
                    {
                      key: 'animal',
                      header: 'آگهی',
                      lead: true,
                      cell: (row) => (
                        <Link className="hz-case__name" href={'/account/listings/' + row.id}>
                          {row.animalNameFa ?? 'بدون نام'}
                        </Link>
                      ),
                    },
                    { key: 'status', header: 'وضعیت', cell: (row) => <StatusBadge size="sm" status={row.status} /> },
                    {
                      key: 'price',
                      header: 'قیمت',
                      numeric: true,
                      cell: (row) => (row.priceToman !== null ? row.priceToman.toLocaleString('fa-IR') + ' تومان' : 'تعیین‌نشده'),
                    },
                    {
                      key: 'mode',
                      header: 'نوع قیمت',
                      hideBelow: 'lg',
                      cell: (row) => (row.priceMode ? PRICE_MODE_FA[row.priceMode as 'EXACT' | 'NEGOTIABLE'] : '—'),
                    },
                    { key: 'images', header: 'تصویر', numeric: true, hideBelow: 'lg', cell: (row) => fa(row.imageCount) },
                    { key: 'owner', header: 'اقدام بعدی با', cell: (row) => <OwnerCell owner={ownerOf(row)} /> },
                  ]}
                />
              </div>
            )}
          </RecordList>
        )}
      </section>

      {ready.length > 0 && marketOpen && creationOpen ? (
        <section className="space-y-md" aria-labelledby="sellable-title">
          <SectionHeader id="sellable-title" title="آماده برای آگهی" countNoun="حیوان" count={fa(ready.length)} />
          <ul className="hz-cardlist" data-testid="sellable-animals">
            {ready.map((row) => (
              <li key={row.animalId} className="hz-cardlist__item">
                <div className="hz-cardlist__row">
                  <div className="min-w-0">
                    <p className="hz-cardlist__title">{row.name ?? 'بدون نام'}</p>
                    <p className="hz-cardlist__meta">
                      به‌عنوان {row.eligibility.sellerKind === 'KENNEL' ? 'کنل تأییدشده' : 'مالک حیوان'}
                    </p>
                  </div>
                  {listed.has(row.animalId) ? (
                    <span className="text-caption text-text-secondary">آگهی فعال دارد</span>
                  ) : (
                    <StartListingForm animalId={row.animalId} label="ساخت آگهی" />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {blocked.length > 0 ? (
        <section className="space-y-md" aria-labelledby="blocked-title">
          <SectionHeader id="blocked-title" title="حیوان‌هایی که هنوز قابل آگهی نیستند" countNoun="حیوان" count={fa(blocked.length)} />
          <div className="grid gap-md md:grid-cols-2">
            {blocked.map((row) => (
              <BlockedAnimalCard key={row.animalId} title={row.name ?? 'بدون نام'} blockers={row.eligibility.blockers} />
            ))}
          </div>
        </section>
      ) : null}
    </PublicShell>
  );
}
