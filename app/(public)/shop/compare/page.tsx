import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '../../../../src/db/client.ts';
import { buildMetadata } from '../../../../src/seo/metadata.ts';
import { site } from '../../../../src/public/request.ts';
import { Breadcrumbs } from '../../../../src/ui/breadcrumbs.tsx';
import { Alert } from '../../../../src/ui/alert.tsx';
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
              inside the table, never the page; every row is labelled. */}
          <div className="hz-compare" style={{ ['--hz-compare-cols' as string]: String(outcome.products.length) }}>
            <div className="hz-compare__table">
              <div className="hz-compare__scroll" role="table" aria-label="مقایسه کالا" data-testid="compare-table">
                <div className="hz-compare__row hz-compare__row--head" role="row">
                  <div className="hz-compare__label" role="columnheader">
                    <span className="hz-visually-hidden">ویژگی</span>
                  </div>
                  {outcome.products.map((product) => (
                    <div key={product.productId} className="hz-compare__cell" role="columnheader" data-testid={'compare-product-' + product.productId}>
                      <div className="hz-compare__product">
                        <span className="hz-compare__name">{product.nameFa}</span>
                        {product.brandFa ? <span className="hz-compare__brand">{product.brandFa}</span> : null}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hz-compare__row" role="row">
                  <div className="hz-compare__label" role="rowheader">
                    <span>کمترین قیمت</span>
                  </div>
                  {outcome.products.map((product) => (
                    <div key={product.productId} className="hz-compare__cell" role="cell" data-testid={'compare-price-' + product.productId}>
                      {product.lowestPriceToman === null ? <span className="hz-compare__cell--muted">—</span> : <>از <b>{fa(product.lowestPriceToman)}</b> تومان</>}
                    </div>
                  ))}
                </div>
                {outcome.attributes.map((attribute) => (
                  <div key={attribute} className="hz-compare__row" role="row">
                    <div className="hz-compare__label" role="rowheader">
                      <span>{attribute}</span>
                    </div>
                    {outcome.products.map((product) => (
                      <div key={product.productId} className="hz-compare__cell" role="cell">
                        {String(product.specifications[attribute] ?? '—')}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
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
