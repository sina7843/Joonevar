import type { Metadata } from 'next';
import { Gallery } from '../../../../src/ui/gallery.tsx';
import { Price } from '../../../../src/ui/price.tsx';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '../../../../src/db/client.ts';
import { buildMetadata } from '../../../../src/seo/metadata.ts';
import { site } from '../../../../src/public/request.ts';
import { JsonLdScript } from '../../../../src/seo/json-ld.tsx';
import { breadcrumbLd } from '../../../../src/seo/structured-data.ts';
import { Breadcrumbs } from '../../../../src/ui/breadcrumbs.tsx';
import { Icon } from '../../../../src/ui/icon.tsx';
import { whenFa } from '../../../../src/ui/desk.tsx';
import { ButtonLink, StickyActionBar } from '../../../../src/ui/button.tsx';
import { SectionHeader } from '../../../../src/ui/section-header.tsx';
import { ProductCard, StockBadge } from '../product-card.tsx';
import { RecordImage } from '../../../../src/ui/record-image.tsx';
import { parseShopFilter, publicProduct, shopPage } from '../../../../src/commerce/shop-discovery.ts';

import { OFFER_CONDITION_FA, type OfferCondition } from '../../../../src/commerce/catalog-model.ts';
import { AddToCartForm } from '../../../../src/commerce/order-forms.tsx';
import { BuyBox, type BuyVariant } from '../../../../src/commerce/buy-box.tsx';
import { SELLER_KIND_FA, type SellerKind } from '../../../../src/commerce/seller-model.ts';
import { Rating, RatingSummary, ReviewStars } from '../../../../src/ui/rating.tsx';
import { setCartLineAction } from '../cart/actions.ts';
import { currentSession } from '../../../../src/authz/request-actor.ts';
import { productAggregate, reviewsOfProduct } from '../../../../src/commerce/reviews.ts';
import { questionsOfProduct } from '../../../../src/commerce/questions.ts';
import { isSaved, recordView } from '../../../../src/commerce/saved.ts';
import { AskQuestionForm, SaveForm } from '../../../../src/commerce/trust-forms.tsx';
import { askQuestionAction, toggleSavedAction } from '../../../account/orders/trust-actions.ts';

export const dynamic = 'force-dynamic';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await publicProduct(db(), slug);
  if (product === null) {
    return buildMetadata({ title: 'کالا پیدا نشد', description: '—', path: '/shop', noindex: true }, site());
  }
  return buildMetadata(
    {
      title: product.nameFa + (product.brandFa ? ' — ' + product.brandFa : ''),
      description:
        (product.descriptionFa ?? '').slice(0, 150) ||
        'کالای ثبت‌شده در فروشگاه همزیست با مقایسه قیمت و موجودی فروشندگان.',
      path: product.path,
      image: product.media[0]
        ? { path: '/media/' + product.media[0].fileId, alt: product.media[0].altFa }
        : undefined,
    },
    site(),
  );
}

/**
 * One product, and every seller offering it — PROMPT-009.
 *
 * The comparison is by price and availability, and the page has no way to know
 * which of the sellers is the platform's own: PRODUCT_DECISIONS §8 says Hamzist
 * has no hidden ranking privilege, and the way to keep that true is to give the
 * ordering nothing to favour with.
 *
 * Structured data is deliberately limited to the breadcrumb, the same choice
 * the animal market made: an Offer graph would state a price and an availability
 * on Hamzist's behalf, and those belong to the sellers.
 */
export default async function ShopProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await publicProduct(db(), slug);
  if (product === null) notFound();
  // A basket belongs to somebody, so the buttons appear only once there is
  // somebody for it to belong to. Nothing about the product itself is hidden.
  const session = await currentSession(db());
  const actor = session?.actor ?? null;
  const signedIn = actor != null;

  // Recorded only where somebody asked for it to be: signed in, history not
  // turned off, and a retention period configured (PROMPT-012).
  if (actor) await recordView(db(), actor, { productId: product.id });

  const [rating, reviews, questions, saved] = await Promise.all([
    productAggregate(db(), product.id),
    reviewsOfProduct(db(), product.id),
    questionsOfProduct(db(), product.id),
    actor?.accountId ? isSaved(db(), actor.accountId, product.id) : Promise.resolve(false),
  ]);

  const cheapest = product.offers.find((offer) => offer.available > 0) ?? product.offers[0] ?? null;
  // K7 buy box: offers grouped by variant (the server's comparison order kept, so
  // the first offer of each group is its best), the in-stock ones first.
  const variants: BuyVariant[] = [];
  for (const offer of product.offers) {
    const key = offer.variantLabelFa ?? '';
    let group = variants.find((candidate) => candidate.key === key);
    if (!group) variants.push((group = { key, labelFa: offer.variantLabelFa ?? 'پیش‌فرض', offers: [] }));
    const seller = product.sellers.get(offer.sellerId);
    (group.offers as BuyVariant['offers'][number][]).push({
      offerId: offer.offerId,
      skuId: offer.skuId,
      sellerNameFa: offer.sellerNameFa,
      sellerMetaFa: [seller ? SELLER_KIND_FA[seller.kind as SellerKind] : null, seller?.cityFa].filter(Boolean).join('، '),
      shippingFa:
        seller?.shippingFromToman == null ? null : (seller.shippingVaries ? 'از ' : '') + fa(seller.shippingFromToman) + ' تومان',
      freeShippingFa: seller?.freeShippingFromToman == null ? null : fa(seller.freeShippingFromToman) + ' تومان',
      priceFa: fa(offer.priceToman),
      available: offer.available,
    });
  }
  for (const group of variants) (group.offers as BuyVariant['offers'][number][]).sort((a, b) => Number(b.available > 0) - Number(a.available > 0));
  // The SKU the buy box opens on: its add form lives there, not twice on the page.
  const boxSku = (variants.find((variant) => (variant.offers[0]?.available ?? 0) > 0) ?? variants[0])?.offers[0]?.skuId ?? null;
  const origin = site().origin;
  const categoryPath = '/shop?category=' + product.categoryId;
  const crumbs = [
    { name: 'خانه', path: '/' },
    { name: 'فروشگاه کالا', path: '/shop' },
    { name: product.categoryNameFa, path: categoryPath },
    { name: product.nameFa, path: product.path },
  ];
  // «کالاهای مرتبط»: the newest public products, this one left out. Hidden when there are none.
  const related = (await shopPage(db(), { ...parseShopFilter({}), page: 1 })).items.filter((item) => item.id !== product.id).slice(0, 4);

  return (
    <div className="space-y-s48 lg:space-y-s64">
      <div className="space-y-xl">
        <JsonLdScript data={breadcrumbLd(crumbs, origin)} />
        <Breadcrumbs items={crumbs} origin={origin} />

        <div className="grid gap-xl lg:grid-cols-2 lg:items-start">
          {/* Gallery: 1:1, the first photo large, the rest below it. */}
          <div className="min-w-0 lg:sticky lg:top-[calc(var(--header-site)+24px)]">
            {product.media.length > 0 ? (
              <Gallery images={product.media} variant="1x1" frameClassName="rounded-xl border border-border-default" testId="product-images" />
            ) : (
              <RecordImage fileId={null} altFa={product.nameFa} variant="1x1" className="rounded-xl border border-border-default" />
            )}
          </div>

          <div className="min-w-0 space-y-lg">
            <header className="space-y-sm border-b border-border-subtle pb-lg">
              <div className="flex flex-wrap items-center gap-sm">
                {product.brandFa ? (
                  <Link href={'/shop?q=' + encodeURIComponent(product.brandFa)} className="hz-link hz-body-sm font-bold">
                    {product.brandFa}
                  </Link>
                ) : null}
                <Link href={categoryPath} className="hz-tag hz-tag--neutral">
                  {product.categoryNameFa}
                </Link>
              </div>
              <h1 className="hz-h1">{product.nameFa}</h1>
              <Rating value={rating.overall} count={rating.count} href={rating.count > 0 ? '#rating-title' : undefined} size="md" />
            </header>

            {cheapest === null ? (
              <div className="hz-price hz-price--lg hz-price--unset" data-testid="product-price">
                <span className="hz-price__amount">قیمتی ثبت نشده</span>
              </div>
            ) : (
              <BuyBox
                productNameFa={product.nameFa}
                variantNameFa="گزینه"
                variants={variants}
                signedIn={signedIn}
                action={setCartLineAction}
              />
            )}

            <section aria-labelledby="offers-title" className="space-y-md">
              <SectionHeader size="sm" id="offers-title" title="همه فروشندگان این کالا" count={fa(product.offers.length)} />
              <ul className="space-y-md" data-testid="product-offers">
                {product.offers.map((offer) => (
                  <li key={offer.offerId} className="hz-card hz-seller space-y-md" data-testid={'offer-' + offer.offerId}>
                    <div className="flex flex-wrap items-start justify-between gap-sm">
                      <div className="hz-entity">
                        <div className="hz-entity__body">
                          <h3 className="hz-entity__name">{offer.sellerNameFa}</h3>
                          <span className="hz-entity__meta">
                            {[OFFER_CONDITION_FA[offer.condition as OfferCondition] ?? offer.condition, offer.variantLabelFa]
                              .filter(Boolean)
                              .join('، ')}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-xs">
                        <Price toman={offer.priceToman} />
                        <StockBadge available={offer.available} size="sm" />
                      </div>
                    </div>
                    {signedIn && offer.skuId !== boxSku ? (
                      <AddToCartForm action={setCartLineAction} skuId={offer.skuId} available={offer.available} labelFa={offer.sellerNameFa} />
                    ) : null}
                  </li>
                ))}
              </ul>
              {signedIn ? (
                <p className="hz-body-sm">
                  <Link href="/shop/cart" className="hz-link hz-link--standalone" data-testid="product-go-to-cart">
                    <Icon name="shoppingCart" size="xs" />
                    رفتن به سبد خرید
                  </Link>
                </p>
              ) : (
                <div className="hz-card hz-card--subtle flex flex-wrap items-center justify-between gap-sm">
                  <p className="hz-body-sm" data-testid="product-order-note">
                    برای افزودن به سبد خرید وارد حساب خود شوید.
                  </p>
                  <ButtonLink href={'/login?returnTo=' + encodeURIComponent(product.path)} tone="secondary" size="sm" iconStart="signIn" mirrorIcon>
                    ورود / ثبت‌نام
                  </ButtonLink>
                </div>
              )}
              {signedIn ? <SaveForm action={toggleSavedAction} productId={product.id} saved={saved} /> : null}
            </section>
          </div>
        </div>

        <div className="grid gap-xl lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
          <section aria-labelledby="specs-title" className="space-y-lg">
            <SectionHeader id="specs-title" title="توضیحات و مشخصات" />
            {/* DS Accordion `--boxed` (K7): description and specifications, both open. */}
            <div className="hz-accordion hz-accordion--boxed">
              {product.descriptionFa ? (
                <details className="hz-accordion__item" open>
                  <summary className="hz-accordion__trigger">
                    <span className="hz-accordion__title">توضیحات</span>
                  </summary>
                  <div className="hz-accordion__panel">
                    <p className="hz-body m-0" data-testid="product-description">
                      {product.descriptionFa}
                    </p>
                  </div>
                </details>
              ) : null}
              <details className="hz-accordion__item" open>
                <summary className="hz-accordion__trigger">
                  <span className="hz-accordion__title">مشخصات</span>
                </summary>
                <div className="hz-accordion__panel space-y-xs">
                  {Object.keys(product.specifications).length === 0 ? (
                    <p className="hz-caption">مشخصه‌ای ثبت نشده است.</p>
                  ) : (
                    <dl className="hz-kv" data-testid="product-specifications">
                      {Object.entries(product.specifications).map(([key, value]) => (
                        <div key={key} className="hz-kv__row">
                          <dt className="hz-kv__key">{key}</dt>
                          <dd className="hz-kv__value">{String(value)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <p className="hz-caption" data-testid="product-species">
                    مناسب برای: {product.speciesCodes.join('، ') || 'اعلام نشده'}
                  </p>
                </div>
              </details>
            </div>
          </section>

          <div className="space-y-xl">
            <section aria-labelledby="rating-title" className="space-y-lg">
              <SectionHeader id="rating-title" title="نظر خریداران" />
              <div className="hz-card space-y-md">
                <div data-testid="product-rating">
                  {rating.count === 0 ? <p className="hz-body">هنوز نظری ثبت نشده است.</p> : <RatingSummary value={rating.overall} count={rating.count} />}
                </div>
                <p className="hz-caption" data-testid="product-rating-note">
                  نظر فقط پشت خریدی ثبت می‌شود که انجام شده باشد، و امتیاز تنها از همین نظرها ساخته می‌شود.
                </p>
                {reviews.length > 0 ? (
                  <ul className="divide-y divide-border-subtle" data-testid="product-reviews">
                    {reviews.map((view) => (
                      <li key={view.row.id} className="py-md" data-testid={'product-review-' + view.row.id}>
                        <article className="space-y-xs">
                          <div className="flex items-center justify-between gap-sm">
                            {/* No reviewer name: nobody agreed to have theirs published with a review. */}
                            <span className="hz-person__text">
                              <span className="hz-person__name">خریدار این کالا</span>
                              <time className="hz-person__sub" dateTime={view.row.createdAt.toISOString()}>
                                {whenFa(view.row.createdAt, false)}
                              </time>
                            </span>
                            <ReviewStars value={(view.row.scoreOne + view.row.scoreTwo + view.row.scoreThree) / 3} />
                          </div>
                          <p className="hz-caption">
                            {[view.row.scoreOne, view.row.scoreTwo, view.row.scoreThree]
                              .map((score, index) => view.dimensionsFa[index] + ': ' + fa(score))
                              .join('، ')}
                          </p>
                          {view.row.bodyFa ? <p className="hz-body-sm">{view.row.bodyFa}</p> : null}
                          {view.row.replyFa ? (
                            <p className="hz-body-sm hz-muted">
                              <b>پاسخ فروشنده:</b> {view.row.replyFa}
                            </p>
                          ) : null}
                        </article>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>

            <section aria-labelledby="questions-title" className="space-y-lg">
              <SectionHeader id="questions-title" title="پرسش و پاسخ" />
              <div className="hz-card space-y-md">
                {questions.length === 0 ? (
                  <p className="hz-caption" data-testid="product-questions-empty">
                    هنوز پرسشی درباره این کالا منتشر نشده است.
                  </p>
                ) : (
                  <ul className="divide-y divide-border-subtle" data-testid="product-questions">
                    {questions.map((question) => (
                      <li key={question.id} className="space-y-xs py-md" data-testid={'product-question-' + question.id}>
                        <span className="hz-caption">پرسش خریدار</span>
                        <p className="hz-body-sm font-bold">{question.bodyFa}</p>
                        {question.answerFa ? (
                          <p className="hz-body-sm hz-muted">
                            <b>پاسخ فروشنده:</b> {question.answerFa}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
                {signedIn ? <AskQuestionForm action={askQuestionAction} productId={product.id} /> : null}
              </div>
            </section>
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section aria-labelledby="related-title">
          <SectionHeader id="related-title" title="کالاهای مرتبط" link={{ href: '/shop' }} />
          <ul className="grid grid-cols-2 gap-md md:gap-s20 lg:grid-cols-4">
            {related.map((item) => (
              <li key={item.id}>
                <ProductCard item={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="hz-body-sm">
        <Link href="/shop" className="hz-link hz-link--standalone" data-testid="back-to-shop">
          <Icon name="arrowLeft" size="xs" mirror />
          بازگشت به فروشگاه
        </Link>
      </p>

      {/* K7 phones: the buy action stays reachable (DS StickyActionBar); from 768 it is in the buy box. */}
      {cheapest ? (
        <StickyActionBar
          label="افزودن به سبد"
          className="md:hidden"
          context={product.nameFa}
          total={fa(cheapest.priceToman) + ' تومان'}
        >
          <ButtonLink href="#offers-title" size="lg" iconStart="shoppingCart">
            افزودن به سبد
          </ButtonLink>
        </StickyActionBar>
      ) : null}
    </div>
  );
}
