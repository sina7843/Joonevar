import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { db } from '../../../src/db/client.ts';
import { publishedVets } from '../../../src/vets/directory.ts';
import { publishedCentres } from '../../../src/centres/service.ts';
import { publishedBreeds } from '../../../src/breeds/service.ts';
import { CentreCard, VetCard } from '../../../src/public/directory-cards.tsx';
import { buildMetadata } from '../../../src/seo/metadata.ts';
import { site } from '../../../src/public/request.ts';
import { BreedCard } from '../../../src/ui/breed-card.tsx';
import { Breadcrumbs } from '../../../src/ui/breadcrumbs.tsx';
import { PageHeader, SectionHeader } from '../../../src/ui/section-header.tsx';

export const dynamic = 'force-dynamic';

const TITLE = 'راهنمای دامپزشکی';
const DESCRIPTION = 'دامپزشکان، مراکز دامپزشکی و نژادهای سگ در همزیست.';
const CRUMBS = [
  { name: 'خانه', path: '/' },
  { name: TITLE, path: '/vet-guide' },
];

export function generateMetadata(): Metadata {
  return buildMetadata({ title: TITLE, description: DESCRIPTION, path: '/vet-guide' }, site());
}

function Section({ id, title, href, cols, items }: { id: string; title: string; href: string; cols: string; items: readonly { key: string; card: ReactNode }[] }) {
  return (
    <section aria-labelledby={id} className="space-y-md">
      <SectionHeader id={id} title={title} link={{ href }} />
      {items.length === 0 ? (
        <p className="hz-body-sm text-text-secondary">هنوز موردی در این بخش منتشر نشده است.</p>
      ) : (
        <ul className={'grid gap-s20 ' + cols}>
          {items.map((item) => (
            <li key={item.key}>{item.card}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The landing of the «راهنمای دامپزشکی» group (KPUB-025, DEC-0287): a few records of each directory, each linking to its full list. */
export default async function VetGuidePage() {
  const [vets, centres, breeds] = await Promise.all([
    publishedVets(db(), { page: 1, pageSize: 4 }),
    publishedCentres(db(), { page: 1, pageSize: 3 }),
    publishedBreeds(db(), { page: 1, pageSize: 4 }),
  ]);
  return (
    <div className="space-y-s48 lg:space-y-s64">
      <div className="space-y-md">
        <Breadcrumbs items={CRUMBS} origin={site().origin} />
        <PageHeader title={TITLE} meta={[DESCRIPTION]} />
      </div>
      <Section
        id="guide-vets"
        title="دامپزشکان"
        href="/veterinarians"
        cols="md:grid-cols-2"
        items={vets.items.map((vet) => ({ key: vet.slug, card: <VetCard vet={vet} /> }))}
      />
      <Section
        id="guide-centres"
        title="مراکز دامپزشکی"
        href="/centers"
        cols="md:grid-cols-2 lg:grid-cols-3"
        items={centres.items.map((centre) => ({ key: centre.slug, card: <CentreCard centre={centre} /> }))}
      />
      <Section
        id="guide-breeds"
        title="نژادهای سگ"
        href="/breeds"
        cols="grid-cols-2 lg:grid-cols-4"
        items={breeds.items.map((breed) => ({ key: breed.slug, card: <BreedCard breed={breed} /> }))}
      />
    </div>
  );
}
