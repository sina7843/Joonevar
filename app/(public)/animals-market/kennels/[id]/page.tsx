import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { db } from '../../../../../src/db/client.ts';
import { formatCivilDateFa } from '../../../../../src/domain/calendar.ts';
import { publicKennel } from '../../../../../src/marketplace/public-listings.ts';
import { buildMetadata } from '../../../../../src/seo/metadata.ts';
import { site } from '../../../../../src/public/request.ts';
import { Breadcrumbs } from '../../../../../src/ui/breadcrumbs.tsx';
import { PageHeader, SectionHeader } from '../../../../../src/ui/section-header.tsx';
import { StatusBadge } from '../../../../../src/ui/status.tsx';
import { ListingCard } from '../../listing-card.tsx';

export const dynamic = 'force-dynamic';

const load = cache((id: string) => publicKennel(db(), id));
type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const kennel = await load((await params).id);
  if (kennel === null) return buildMetadata({ title: 'کنل پیدا نشد', description: '—', path: '/animals-market', noindex: true }, site());
  return buildMetadata(
    { title: 'کنل ' + kennel.nameFa, description: 'نژادها و آگهی‌های کنل تأییدشده ' + kennel.nameFa + ' در همزیست.', path: kennel.path },
    site(),
  );
}

/**
 * A kennel's public page (CMPB-062, DEC-0287): what the association approved
 * and what is on sale now. Contact is through an advert's own message form; the
 * owner's name, phone and address are not published.
 */
export default async function PublicKennelPage({ params }: Params) {
  const kennel = await load((await params).id);
  if (kennel === null) notFound();
  const { listings } = kennel;

  return (
    <div className="space-y-s48 lg:space-y-s64">
      <div className="space-y-xl">
        <div className="space-y-md">
          <Breadcrumbs
            items={[
              { name: 'خانه', path: '/' },
              { name: 'بازار فروش حیوان', path: '/animals-market' },
              { name: kennel.nameFa, path: kennel.path },
            ]}
            origin={site().origin}
          />
          <PageHeader
            title={<span data-testid="kennel-name">{kennel.nameFa}</span>}
            aside={<StatusBadge status="APPROVED" />}
            meta={['کنل', ...(kennel.placeFa ? [kennel.placeFa] : [])]}
          />
        </div>
        <section className="hz-card space-y-md" aria-labelledby="kennel-facts-title">
          <SectionHeader size="sm" id="kennel-facts-title" title="مشخصات کنل" />
          <dl className="hz-kv" data-testid="kennel-facts">
            {kennel.nameEn ? (
              <div className="hz-kv__row">
                <dt className="hz-kv__key">نام ثبت‌شده</dt>
                <dd className="hz-kv__value">
                  <bdi dir="ltr">{kennel.nameEn}</bdi>
                </dd>
              </div>
            ) : null}
            <div className="hz-kv__row">
              <dt className="hz-kv__key">نژادهای این کنل</dt>
              <dd className="hz-kv__value">
                {kennel.breeds.map((breed, index) => (
                  <span key={breed.nameFa}>
                    {index > 0 ? '، ' : null}
                    {breed.href ? (
                      <Link className="hz-link" href={breed.href}>
                        {breed.nameFa}
                      </Link>
                    ) : (
                      breed.nameFa
                    )}
                  </span>
                ))}
              </dd>
            </div>
            {kennel.approvedAt ? (
              <div className="hz-kv__row">
                <dt className="hz-kv__key">تاریخ تأیید</dt>
                <dd className="hz-kv__value">{formatCivilDateFa(kennel.approvedAt)}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>

      <section aria-labelledby="kennel-listings-title" className="space-y-md">
        <SectionHeader id="kennel-listings-title" title="آگهی‌های این کنل" />
        {listings.items.length === 0 ? (
          <p className="hz-body-sm text-text-secondary">این کنل اکنون آگهی فعالی ندارد.</p>
        ) : (
          <ul className="grid gap-s20 md:grid-cols-2 lg:grid-cols-4" data-testid="kennel-listings">
            {listings.items.map((card) => (
              <li key={card.id}>
                <ListingCard card={card} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
