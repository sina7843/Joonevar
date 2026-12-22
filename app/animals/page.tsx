import Link from 'next/link';
import { guardRoute } from '../../src/authz/guard.ts';
import { AccessDenied } from '../../src/ui/access-denied.tsx';
import { PublicShell } from '../../src/ui/shell.tsx';
import { EmptyState } from '../../src/ui/states.tsx';
import { ButtonLink, StickyActionBar } from '../../src/ui/button.tsx';
import { PageHeader } from '../../src/ui/section-header.tsx';
import { Identifier, StatusBadge } from '../../src/ui/status.tsx';
import { RecordList, type RawSearch } from '../../src/ui/record-list.tsx';
import { familyOfRow } from '../../src/ui/record-list-model.ts';
import { db } from '../../src/db/client.ts';
import { listAnimals } from '../../src/animals/service.ts';
import { referenceBreeds } from '../../src/db/schema/core.ts';

export const dynamic = 'force-dynamic';

const fa = (n: number) => n.toLocaleString('fa-IR');

/** The owner's animals (P05, tiles). Each tile links to its own independent file (§10). */
export default async function AnimalsPage({ searchParams }: { searchParams: Promise<RawSearch> }) {
  const guard = await guardRoute('/animals');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const animals = await listAnimals(db(), guard.actor);
  const search = await searchParams;
  const breeds = await db().select().from(referenceBreeds);
  const drafts = animals.filter((animal) => animal.status !== 'REGISTERED').length;

  return (
    <PublicShell
      actor={guard.actor}
      title="حیوان‌های من"
      pathname="/animals"
      primaryAction={{
        href: '/animals/new',
        label: 'ثبت حیوان هم‌زیست',
        icon: 'plus',
      }}
      header={
        <PageHeader
          title="حیوان‌های من"
          meta={
            animals.length > 0
              ? [fa(animals.length) + ' حیوان' + (drafts > 0 ? '، ' + fa(drafts) + ' پیش‌نویس' : '')]
              : undefined
          }
        />
      }
    >
      {animals.length === 0 ? (
        <EmptyState
          title="هنوز حیوانی ثبت نکرده‌اید"
          description="پس از ثبت، پرونده مستقل هر حیوان در همین فهرست دیده می‌شود."
          action={<ButtonLink href="/animals/new">ثبت حیوان هم‌زیست</ButtonLink>}
        />
      ) : (
        <RecordList path="/animals" search={search} label="حیوان‌ها" rows={animals} pageSize={24} familyOf={(animal) => familyOfRow(animal.status)}>
          {(items) => (
            <ul className="grid grid-cols-2 gap-md md:grid-cols-3 md:gap-lg lg:grid-cols-4" aria-label="حیوان‌های من">
              {items.map((animal) => {
                const registered = animal.status === 'REGISTERED';
                const name = animal.name ?? 'بدون نام';
                return (
                  <li key={animal.id} className="min-w-0">
                    <Link
                      href={registered ? '/animals/' + animal.id : '/animals/' + animal.id + '/edit'}
                      className="hz-animal-tile hz-card--interactive h-full"
                    >
                      <div className="hz-media hz-media--4x3">
                        {animal.photoFileId ? (
                          // Private photo: only through the authorised file route.
                          <img
                            src={'/api/files/' + animal.photoFileId}
                            alt={'تصویر ' + name}
                            loading="lazy"
                            width={800}
                            height={600}
                          />
                        ) : (
                          <div className="hz-media__empty">
                            <img src="/brand/logo/symbol.svg" alt="" />
                            <span className="hz-media__alt">تصویر ثبت نشده</span>
                          </div>
                        )}
                      </div>
                      <div className="hz-animal-tile__body">
                        <div className="flex flex-wrap items-center justify-between gap-sm">
                          <span className={animal.name ? 'hz-animal__name' : 'hz-animal__name hz-muted'} title={animal.name ?? undefined}>
                            {name}
                          </span>
                          {/* A registered animal is the norm; only a draft says so (KUSR-049). */}
                          {registered ? null : <StatusBadge status={animal.status} size="sm" />}
                        </div>
                        <span className="hz-animal__meta">
                          {/* A draft says how far it got instead of the sex (CMPA1-020). */}
                          {[
                            'سگ',
                            breeds.find((breed) => breed.id === animal.breedId)?.nameFa,
                            registered
                              ? animal.sex === 'MALE' ? 'نر' : animal.sex === 'FEMALE' ? 'ماده' : null
                              : 'مرحله ' + fa(Math.min(Math.max(animal.draftStep, 1), 6)) + ' از ۶',
                          ].filter(Boolean).join('، ')}
                        </span>
                        <span className="hz-animal__meta">
                          {animal.petId ? <Identifier label="شناسه:" value={animal.petId} /> : 'شناسه: —'}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </RecordList>
      )}
      {animals.length > 0 ? (
        // The main action stays reachable on phones (DS StickyActionBar, KUSR-049).
        <StickyActionBar label="ثبت حیوان" className="hz-hide-lg" overTabs>
          <ButtonLink href="/animals/new" block size="lg" iconStart="plus">
            ثبت حیوان هم‌زیست
          </ButtonLink>
        </StickyActionBar>
      ) : null}
    </PublicShell>
  );
}
