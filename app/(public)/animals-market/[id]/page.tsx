import type { Metadata } from 'next';
import { Gallery } from '../../../../src/ui/gallery.tsx';
import { formatCivilDateFa } from '../../../../src/domain/calendar.ts';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '../../../../src/db/client.ts';
import { buildMetadata } from '../../../../src/seo/metadata.ts';
import { site } from '../../../../src/public/request.ts';
import { Breadcrumbs } from '../../../../src/ui/breadcrumbs.tsx';
import { currentActor } from '../../../../src/authz/request-actor.ts';
import { Divider } from '../../../../src/ui/divider.tsx';
import { Alert } from '../../../../src/ui/alert.tsx';
import { Identifier, StatusBadge } from '../../../../src/ui/status.tsx';
import { InlineMessage } from '../../../../src/ui/inline-message.tsx';
import { RecordImage } from '../../../../src/ui/record-image.tsx';
import { Icon } from '../../../../src/ui/icon.tsx';
import { PageHeader, SectionHeader } from '../../../../src/ui/section-header.tsx';
import { publicListing, publicListings } from '../../../../src/marketplace/public-listings.ts';
import { PROMOTED_LABEL_FA, parseListingFilter } from '../../../../src/marketplace/discovery-model.ts';
import { SELLER_KIND_FA } from '../../../../src/marketplace/listing-eligibility.ts';
import { MessageSeller } from '../../../account/purchases/forms.tsx';
import { ButtonLink, StickyActionBar } from '../../../../src/ui/button.tsx';
import { ListingCard, ListingPrice, ageFa } from '../listing-card.tsx';

export const dynamic = 'force-dynamic';

const DATE_FA = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'long', timeZone: 'Asia/Tehran' });

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const listing = await publicListing(db(), id);
  if (listing === null) return buildMetadata({ title: 'آگهی پیدا نشد', description: '—', path: '/animals-market', noindex: true }, site());
  return buildMetadata(
    {
      title: listing.titleFa + (listing.animal.breedFa ? ' — ' + listing.animal.breedFa : ''),
      description:
        (listing.descriptionFa ?? '').slice(0, 150) ||
        'آگهی فروش حیوان ثبت‌شده در همزیست با اطلاعات قطعی پرونده و اظهارات فروشنده.',
      path: listing.path,
      // A reserved advert stays readable for whoever holds its link, and is not
      // something to send new people to.
      noindex: listing.reserved,
      image: listing.mediaFileIds[0]
        ? { path: '/media/' + listing.mediaFileIds[0].fileId, alt: listing.mediaFileIds[0].altFa }
        : undefined,
    },
    site(),
  );
}

const SPECIES_FA: Record<string, string> = { DOG: 'سگ', CAT: 'گربه' };

function Row({ label, children, testId, empty = false }: { label: string; children: React.ReactNode; testId?: string; empty?: boolean }) {
  return (
    <div className="hz-kv__row">
      <dt className="hz-kv__key">{label}</dt>
      <dd className={empty ? 'hz-kv__value hz-kv__value--empty' : 'hz-kv__value'} data-testid={testId}>
        {children}
      </dd>
    </div>
  );
}

/**
 * One public advert — Phase 3, PROMPT-004, drawn as DS P03 / key screen K6:
 * the gallery and the animal's facts in the main column, the price, the ask-to-
 * buy form and the seller in the side column (sticky from 1024), then similar
 * adverts.
 *
 * Two halves, the same way the seller's own page is split. What Hamzist holds
 * about the animal is stated as fact and read from the animal record. What only
 * the seller knows is labelled as the seller's statement, so a buyer can tell
 * the difference between a certified identity and an unverifiable claim.
 *
 * Structured data is deliberately limited to the breadcrumb. A Product or Offer
 * graph would tell a search engine that Hamzist is selling an animal at a
 * price, and neither of those is true: the deposit is a commission and the rest
 * of the price is settled outside.
 */
export default async function PublicListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await publicListing(db(), id);
  if (listing === null) notFound();

  const origin = site().origin;
  const loginHref = (await currentActor(db())) ? null : '/login?next=' + encodeURIComponent(listing.path);
  const crumbs = [
    { name: 'خانه', path: '/' },
    { name: 'بازار فروش حیوان', path: '/animals-market' },
    { name: listing.titleFa, path: listing.path },
  ];
  const images = listing.mediaFileIds.filter((item) => item.kind === 'IMAGE');
  const video = listing.mediaFileIds.find((item) => item.kind === 'VIDEO') ?? null;
  const sexFa = listing.animal.sex === 'MALE' ? 'نر' : listing.animal.sex === 'FEMALE' ? 'ماده' : null;
  // «حدود» when the birth date itself is an estimate.
  const exactAge = ageFa(listing.animal.birthDate);
  const age = exactAge ? (listing.animal.birthDateApproximate ? 'حدود ' : '') + exactAge : null;
  // Similar adverts: the newest public ones, this one left out. Hidden when there are none.
  const similar = (await publicListings(db(), { ...parseListingFilter({}), page: 1, pageSize: 5 })).items
    .filter((card) => card.id !== listing.id)
    .slice(0, 4);

  return (
    <div className="space-y-s48 lg:space-y-s64">
      <div className="space-y-xl">
        <div className="space-y-md">
          <Breadcrumbs items={crumbs} origin={origin} />
          <PageHeader
            title={<span data-testid="listing-title">{listing.titleFa}</span>}
            aside={
              listing.promoted || listing.reserved ? (
                <span className="flex flex-wrap gap-xs">
                  {listing.promoted ? (
                    <StatusBadge tone="warning">
                      <span data-testid="listing-ad-label">{PROMOTED_LABEL_FA}</span>
                    </StatusBadge>
                  ) : null}
                  {listing.reserved ? (
                    <span data-testid="listing-reserved">
                      <StatusBadge status="RESERVED" />
                    </span>
                  ) : null}
                </span>
              ) : undefined
            }
            meta={[
              ...(listing.animal.breedFa
                ? [
                    <>
                      <Icon name="pawPrint" size="xs" />
                      {listing.animal.breedFa}
                    </>,
                  ]
                : []),
              ...(sexFa ? [sexFa] : []),
              ...(age ? [age] : []),
              ...(listing.placeFa
                ? [
                    <>
                      <Icon name="mapPin" size="xs" />
                      {listing.placeFa}
                    </>,
                  ]
                : []),
              ...(listing.publishedAt ? ['منتشرشده ' + DATE_FA.format(listing.publishedAt)] : []),
              // KPUB-028: how long the advert is still shown, in whole days.
              ...(listing.expiresAt && listing.expiresAt.getTime() > Date.now()
                ? [Math.ceil((listing.expiresAt.getTime() - Date.now()) / 86_400_000).toLocaleString('fa-IR') + ' روز تا پایان نمایش']
                : []),
            ]}
          />
        </div>

        <div className="grid gap-xl lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          {/* Gallery: 4:3, the first photo large, the rest beside it. */}
          <div className="min-w-0 space-y-md lg:col-start-1">
            {images.length > 0 ? (
              <Gallery images={images} variant="4x3" frameClassName="rounded-xl" testId="listing-images" />
            ) : (
              <RecordImage fileId={null} altFa={listing.titleFa} variant="4x3" className="rounded-xl" />
            )}
            {video ? (
              <video controls preload="metadata" className="w-full rounded-xl border border-border-default" data-testid="listing-video">
                <source src={'/media/' + video.fileId} type="video/mp4" />
              </video>
            ) : null}
          </div>

          {/* Side column: price and the one action, the seller, the safety note. */}
          <aside aria-label="خرید و فروشنده" className="min-w-0 space-y-lg lg:sticky lg:top-[calc(var(--header-site)+24px)] lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <section className="hz-card space-y-md" aria-label="قیمت">
              <ListingPrice mode={listing.priceMode} amount={listing.priceToman} size="lg" testId="listing-price" />
              {listing.handoverFromFa ? (
                <p className="hz-meta__item text-body-sm" data-testid="listing-handover">
                  <Icon name="calendarBlank" size="xs" />
                  زودترین تاریخ تحویل: {listing.handoverFromFa}
                </p>
              ) : null}
              {/*
                Asking to buy is where the public part ends (PROMPT-005). Reading the
                advert needs nothing; the request itself needs a verified identity, and
                the server says so when the form is posted — the page never decides it.
              */}
              {listing.reserved ? (
                <Alert tone="neutral" title="این حیوان رزرو شده است">
                  <span data-testid="listing-reserved-notice">
                    بیعانه این آگهی پرداخت شده و فعلاً درخواست تازه‌ای پذیرفته نمی‌شود.
                  </span>
                </Alert>
              ) : (
                <>
                  <MessageSeller listingId={listing.id} loginHref={loginHref} />
                  <p className="hz-caption">
                    {(loginHref ? 'برای پیام دادن باید وارد شوید. ' : '') + 'گفت‌وگو و پیشنهاد قیمت در همزیست ثبت می‌شود.'}
                  </p>
                </>
              )}
              <Divider subtle />
              <div>
                <ButtonLink tone="ghost" iconStart="flag" href={'/report/listing/' + listing.id} data-testid="report-listing-link">
                  گزارش آگهی
                </ButtonLink>
              </div>
            </section>

            <article className="hz-card hz-seller relative" aria-labelledby="listing-seller" data-testid="listing-seller">
              <p className="hz-caption">فروشنده</p>
              <div className="hz-entity">
                <RecordImage variant="thumb-lg" fileId={null} altFa={null} />
                <div className="hz-entity__body">
                  <h2 className="hz-entity__name" id="listing-seller">
                    {listing.kennel ? (
                      // Below 768 the whole card is the link (DS SellerCard).
                      <Link href={listing.kennel.path} className="hz-link max-md:after:absolute max-md:after:inset-0" data-testid="listing-kennel-link">
                        {listing.kennel.nameFa}
                      </Link>
                    ) : (
                      (listing.kennelNameFa ?? SELLER_KIND_FA[listing.sellerKind as 'OWNER' | 'KENNEL'])
                    )}
                  </h2>
                  {/* An owner's advert names only the kind and the city, never the person (KPUB-034). */}
                  <span className="hz-entity__meta">
                    {[SELLER_KIND_FA[listing.sellerKind as 'OWNER' | 'KENNEL'], listing.placeFa].filter(Boolean).join('، ')}
                  </span>
                </div>
                {listing.kennel ? (
                  <StatusBadge status="APPROVED" size="sm" />
                ) : null}
              </div>
              {listing.kennel && (listing.kennel.breedsFa.length > 0 || listing.kennel.nameEn) ? (
                <div className="hz-seller__shipping hz-body-sm">
                  {listing.kennel.breedsFa.length > 0 ? <span>{'نژادهای این کنل: ' + listing.kennel.breedsFa.join('، ')}</span> : null}
                  {listing.kennel.nameEn ? (
                    <span>
                      نام ثبت‌شده: <bdi dir="ltr">{listing.kennel.nameEn}</bdi>
                    </span>
                  ) : null}
                </div>
              ) : null}
            </article>

            {/* K6 «مدارک و سلامت» (KPUB-033): what Hamzist issued first, then what only the seller says, labelled as such. */}
            <section className="hz-card space-y-md" aria-labelledby="listing-papers-title">
              <SectionHeader size="sm" id="listing-papers-title" title="مدارک و سلامت" />
              <dl className="hz-kv">
                <Row label="برگه ثبتی" empty={!listing.animal.petId}>
                  {listing.animal.petId ? <StatusBadge status="ISSUED" size="sm" /> : '—'}
                </Row>
                <Row label="شجره‌نامه" empty={!listing.animal.pedigreeIssued}>
                  {listing.animal.pedigreeIssued ? <StatusBadge status="ISSUED" size="sm" /> : '—'}
                </Row>
                <Row label="تست اصالت والدین" empty={!listing.animal.parentageFinal}>
                  {listing.animal.parentageFinal ? 'نتیجه نهایی دارد' : '—'}
                </Row>
              </dl>
              <dl className="hz-kv" data-testid="listing-declarations">
                <Row label="واکسیناسیون" empty={!listing.vaccinationFa}>
                  {listing.vaccinationFa ?? 'اعلام نشده'}
                </Row>
                <Row label="عقیم‌سازی" empty={!listing.neuterFa}>
                  {listing.neuterFa ?? 'اعلام نشده'}
                </Row>
              </dl>
              <InlineMessage testId="listing-disclaimer">
                وضعیت واکسیناسیون و عقیم‌سازی را فروشنده اعلام کرده است و توسط همزیست تأیید نشده‌اند.
              </InlineMessage>
            </section>

            <InlineMessage testId="listing-handover-note">
              تحویل حیوان و انتقال مالکیت با کد تحویل در همزیست ثبت می‌شود. کد را فقط هنگام تحویل حضوری به فروشنده بگویید.
            </InlineMessage>

            <InlineMessage testId="listing-safety">
              پیش از هر پرداختی: بیعانه فقط داخل همزیست پرداخت می‌شود و برابر کارمزد همزیست است. باقی مبلغ بیرون از همزیست تسویه
              می‌شود و همزیست درباره آن داوری نمی‌کند.
            </InlineMessage>
          </aside>

          <div className="min-w-0 space-y-lg lg:col-start-1">
            <section className="hz-card" aria-labelledby="listing-facts-title">
              <SectionHeader
                size="sm"
                id="listing-facts-title"
                title="مشخصات حیوان"
                link={{ href: '/verify' + (listing.animal.petId ? '?code=' + encodeURIComponent(listing.animal.petId) : ''), label: 'استعلام اصالت' }}
              />
              <p className="hz-caption">این موارد از پرونده ثبت‌شده حیوان در همزیست خوانده می‌شوند.</p>
              <dl className="hz-kv hz-kv--2col mt-sm" data-testid="listing-facts">
                <Row label="شناسه حیوان" empty={!listing.animal.petId}>
                  {listing.animal.petId ? <Identifier value={listing.animal.petId} copy /> : '—'}
                </Row>
                {/* The chip number is not public: its last four digits are (DEC-0235). */}
                <Row label="شماره میکروچیپ" testId="listing-fact-chip" empty={!listing.animal.microchipMasked}>
                  {listing.animal.microchipMasked ? (
                    <bdi className="hz-id" dir="ltr">
                      {listing.animal.microchipMasked}
                    </bdi>
                  ) : (
                    'ثبت نشده'
                  )}
                </Row>
                <Row label="گونه و نژاد">{[SPECIES_FA[listing.animal.species] ?? listing.animal.species, listing.animal.breedFa].filter(Boolean).join('، ')}</Row>
                <Row label="جنس" empty={sexFa === null}>
                  {sexFa ?? '—'}
                </Row>
                <Row label="سن" empty={age === null}>
                  {age ?? '—'}
                </Row>
                <Row label="تاریخ تولد" empty={!listing.animal.birthDate}>
                  {listing.animal.birthDate ? formatCivilDateFa(listing.animal.birthDate) : '—'}
                </Row>
                <Row label="شهر" empty={!listing.placeFa}>
                  {listing.cityFa ?? listing.placeFa ?? '—'}
                </Row>
              </dl>
            </section>

            <section className="hz-card" aria-labelledby="listing-parents-title" data-testid="listing-parents">
              <SectionHeader size="sm" id="listing-parents-title" title="والدین" />
              <div className="grid gap-md md:grid-cols-2">
                {(
                  [
                    ['پدر', listing.parents.sire],
                    ['مادر', listing.parents.dam],
                  ] as const
                ).map(([role, parent]) => (
                  <div key={role} className="hz-entity">
                    <RecordImage variant="thumb-lg" fileId={null} altFa={null} />
                    <div className="hz-entity__body">
                      <span className="hz-entity__meta">{[role, parent?.breedFa].filter(Boolean).join('، ')}</span>
                      <h3 className="hz-entity__name">
                        {parent === null ? (
                          'ثبت نشده'
                        ) : parent.petId ? (
                          <Link href={'/verify?code=' + encodeURIComponent(parent.petId)}>{parent.nameFa ?? 'بدون نام'}</Link>
                        ) : (
                          (parent.nameFa ?? 'بدون نام')
                        )}
                      </h3>
                      {parent?.petId ? (
                        <span>
                          <bdi className="hz-id" dir="ltr">
                            {parent.petId}
                          </bdi>
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {listing.descriptionFa ? (
              <section className="hz-card" aria-labelledby="listing-description-title">
                <SectionHeader size="sm" id="listing-description-title" title="توضیح آگهی" />
                <p className="hz-body whitespace-pre-line" data-testid="listing-description">
                  {listing.descriptionFa}
                </p>
              </section>
            ) : null}

            {listing.healthNoteFa || listing.reasonForSaleFa ? (
              <section className="hz-card" aria-labelledby="listing-seller-notes-title">
                <SectionHeader size="sm" id="listing-seller-notes-title" title="گفته‌های فروشنده" />
                <dl className="hz-kv">
                  {listing.healthNoteFa ? <Row label="یادداشت سلامت">{listing.healthNoteFa}</Row> : null}
                  {listing.reasonForSaleFa ? <Row label="دلیل فروش">{listing.reasonForSaleFa}</Row> : null}
                </dl>
              </section>
            ) : null}

            <section className="hz-card" aria-labelledby="listing-delivery-title">
              <SectionHeader size="sm" id="listing-delivery-title" title="تحویل" />
              <p className="hz-body" data-testid="listing-delivery">
                {listing.deliveryFa.length > 0 ? listing.deliveryFa.join('، ') : 'اعلام نشده'}
              </p>
            </section>
          </div>
        </div>
      </div>

      {similar.length > 0 ? (
        <section aria-labelledby="similar-title">
          <SectionHeader id="similar-title" title="آگهی‌های مشابه" link={{ href: '/animals-market' }} />
          <ul className="grid grid-cols-2 gap-md md:gap-s20 lg:grid-cols-4">
            {similar.map((card) => (
              <li key={card.id}>
                <ListingCard card={card} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* K6 phones: the one action stays reachable (DS StickyActionBar); from 768 the side column holds it. */}
      {listing.reserved ? null : (
        <StickyActionBar
          label="تماس با فروشنده"
          className="md:hidden"
          context={listing.titleFa + '، قابل مذاکره'}
          total={listing.priceToman !== null ? listing.priceToman.toLocaleString('fa-IR') + ' تومان' : undefined}
        >
          <MessageSeller listingId={listing.id} loginHref={loginHref} compact />
        </StickyActionBar>
      )}
    </div>
  );
}
