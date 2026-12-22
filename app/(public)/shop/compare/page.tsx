import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '../../../../src/db/client.ts';
import { buildMetadata } from '../../../../src/seo/metadata.ts';
import { site } from '../../../../src/public/request.ts';
import { Breadcrumbs } from '../../../../src/ui/breadcrumbs.tsx';
import { Alert } from '../../../../src/ui/alert.tsx';
import { ButtonLink } from '../../../../src/ui/button.tsx';
import { Icon } from '../../../../src/ui/icon.tsx';
import { RecordImage } from '../../../../src/ui/record-image.tsx';
import { CompareFrame } from '../../../../src/commerce/compare-frame.tsx';
import { compare } from '../../../../src/commerce/saved.ts';

export const dynamic = 'force-dynamic';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');

export function generateMetadata(): Metadata {
  // A comparison is a view of a particular basket of ids; there is nothing
  // here for an index.
  return buildMetadata(
    { title: 'مقایسه کالا', description: 'مقایسه کالاهای یک دسته', path: '/shop/compare', noindex: true },
    site(),
  );
}

/**
 * Products side by side, within one category — PROMPT-012.
 *
 * Only within one, because the specifications are what a comparison shows and
 * two categories share none: a table of food against collars would be rows of
 * blanks pretending to be a comparison.
 */
export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = params.ids;
  const ids = (Array.isArray(raw) ? raw : (raw ?? '').split(','))
    .map((id) => id.trim())
    .filter(Boolean);
  const outcome = await compare(db(), ids);

  const row = (label: string, cells: readonly string[], testId?: string) => ({ label, cells, testId, same: new Set(cells).size === 1 });
  const rows =
    'refusalFa' in outcome
      ? []
      : [
          row(
            'کمترین قیمت',
            outcome.products.map((product) => (product.lowestPriceToman === null ? 'تعیین‌نشده' : 'از ' + fa(product.lowestPriceToman) + ' تومان')),
            'compare-price-',
          ),
          ...outcome.attributes.map((attribute) => row(attribute, outcome.products.map((product) => String(product.specifications[attribute] ?? '—')))),
        ];

  const crumbs = [
    { name: 'خانه', path: '/' },
    { name: 'فروشگاه', path: '/shop' },
    { name: 'مقایسه', path: '/shop/compare' },
  ];

  return (
    <div className="space-y-lg">
      <Breadcrumbs items={crumbs} origin={site().origin} />
      <h1 className="hz-h2">مقایسه کالا</h1>

      {'refusalFa' in outcome ? (
        <Alert tone="info" title="مقایسه انجام نشد">
          <span data-testid="compare-refusal">{outcome.refusalFa}</span>
        </Alert>
      ) : (
        <>
          <p className="text-caption text-text-secondary" data-testid="compare-category">
            دسته: {outcome.categoryNameFa}
          </p>
          {/* DS CompareTable (CMPA1-051): an ARIA table on the bundle grid; on phones two products show and the rest scroll
              inside the table, never the page. */}
          <CompareFrame
            count={outcome.products.length}
            clear={
              <ButtonLink tone="ghost" size="sm" href="/shop">
                پاک کردن همه
              </ButtonLink>
            }
          >
            <div className="hz-compare__row hz-compare__row--head" role="row">
              <div className="hz-compare__label" role="columnheader">
                <span className="hz-visually-hidden">ویژگی</span>
              </div>
              {outcome.products.map((product) => (
                <div key={product.productId} className="hz-compare__cell" role="columnheader" data-testid={'compare-product-' + product.productId}>
                  <div className="hz-compare__product">
                    <RecordImage fileId={product.imageFileId} altFa={product.nameFa} variant="thumb-lg" />
                    {product.slug ? (
                      <Link className="hz-compare__name" href={'/shop/' + product.slug}>
                        {product.nameFa}
                      </Link>
                    ) : (
                      <span className="hz-compare__name">{product.nameFa}</span>
                    )}
                    {product.brandFa ? <span className="hz-compare__brand">{product.brandFa}</span> : null}
                    {/* Fewer than two leaves nothing to compare, so «حذف» needs a third. */}
                    {outcome.products.length > 2 ? (
                      <Link
                        className="hz-icon-btn hz-compare__remove"
                        href={'/shop/compare?ids=' + outcome.products.filter((other) => other !== product).map((other) => other.productId).join(',')}
                        aria-label={'حذف ' + product.nameFa + ' از مقایسه'}
                      >
                        <Icon name="x" size="sm" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
            {rows.map((row) => (
              <div key={row.label} className={row.same ? 'hz-compare__row hz-compare__row--same' : 'hz-compare__row'} role="row">
                <div className="hz-compare__label" role="rowheader">
                  <span>{row.label}</span>
                </div>
                {row.cells.map((cell, index) => (
                  <div key={outcome.products[index]!.productId} className={cell === '—' ? 'hz-compare__cell hz-compare__cell--muted' : 'hz-compare__cell'} role="cell" data-testid={row.testId ? row.testId + outcome.products[index]!.productId : undefined}>
                    {cell}
                  </div>
                ))}
              </div>
            ))}
            <div className="hz-compare__row" role="row">
              <div className="hz-compare__label" role="rowheader">
                <span>خرید</span>
              </div>
              {outcome.products.map((product) => (
                <div key={product.productId} className="hz-compare__cell" role="cell">
                  {product.slug ? (
                    <ButtonLink tone="secondary" size="sm" href={'/shop/' + product.slug} aria-label={'دیدن و خرید ' + product.nameFa}>
                      دیدن و خرید
                    </ButtonLink>
                  ) : (
                    '—'
                  )}
                </div>
              ))}
            </div>
          </CompareFrame>
        </>
      )}

      <p className="text-caption">
        <Link href="/shop" className="text-text-brand" data-testid="compare-back">
          بازگشت به فروشگاه
        </Link>
      </p>
    </div>
  );
}
