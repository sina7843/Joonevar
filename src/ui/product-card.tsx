import Link from 'next/link';
import { Icon } from './icon.tsx';
import { Price } from './price.tsx';
import { RecordImage } from './record-image.tsx';
import type { ShopCard } from '../commerce/shop-discovery.ts';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');

/**
 * DS *StockBadge* (CMPB-059): «موجود», «فقط n عدد» at or under `lowAt`,
 * «ناموجود», «رزروشده» for a held unit, and `--action` («موجودی را به‌روز
 * کنید») on the seller's side. Never colour alone: the word is always there.
 */
export function StockBadge({
  available,
  size = 'md',
  lowAt = 3,
  reserved = false,
  action = false,
  children,
}: {
  available: number;
  size?: 'md' | 'sm';
  /** The low-stock line; the shop's own threshold when it has one. */
  lowAt?: number;
  reserved?: boolean;
  /** Seller view: the stock needs the seller's attention. */
  action?: boolean;
  children?: React.ReactNode;
}) {
  const state = action ? 'action' : reserved ? 'reserved' : available <= 0 ? 'out' : available <= lowAt ? 'low' : 'in';
  const text =
    state === 'action'
      ? 'موجودی را به‌روز کنید'
      : state === 'reserved'
        ? 'رزروشده'
        : state === 'out'
          ? 'ناموجود'
          : state === 'low'
            ? 'فقط ' + fa(available) + ' عدد'
            : 'موجود';
  return (
    <span className={['hz-stock', 'hz-stock--' + state, size === 'sm' ? 'hz-stock--sm' : ''].filter(Boolean).join(' ')}>
      <Icon name="package" size="xs" />
      {children ?? text}
    </span>
  );
}

/** DS *ProductCard* (`.hz-listing.hz-product`): 1:1 photo, brand, two-line name, «از …» price, stock. */
export function ProductCard({ item }: { item: ShopCard }) {
  return (
    <Link href={'/shop/' + item.slug} className="hz-listing hz-product hz-card--interactive h-full" data-testid={'shop-item-' + item.id}>
      <RecordImage fileId={item.imageFileId} altFa={item.imageAltFa ?? item.nameFa} variant="1x1" />
      <div className="hz-listing__body">
        <span className="hz-product__brand">{[item.brandFa, item.categoryNameFa].filter(Boolean).join('، ')}</span>
        <h3 className="hz-product__name">{item.nameFa}</h3>
        {/* DS ProductCard compact rating: one star, the average and the count; nothing drawn as a score without reviews. */}
        {item.rating.count > 0 ? (
          <span
            className="hz-rating"
            role="img"
            aria-label={'امتیاز ' + item.rating.overall.toLocaleString('fa-IR', { maximumFractionDigits: 1 }) + ' از ۵، ' + fa(item.rating.count) + ' نظر'}
            data-testid={'shop-rating-' + item.id}
          >
            <Icon name="star" size="xs" weight="fill" />
            {item.rating.overall.toLocaleString('fa-IR', { maximumFractionDigits: 1 })}
            <span className="hz-rating__count">{'(' + fa(item.rating.count) + ')'}</span>
          </span>
        ) : (
          <span className="hz-rating hz-rating--none">هنوز نظری ثبت نشده</span>
        )}
        <Price toman={item.fromPriceToman} from testId={'shop-price-' + item.id} />
        {/* DS ProductCard: in stock is the norm and says nothing; only low or out of stock is shown. */}
        {item.available <= 3 ? <StockBadge available={item.available} size="sm" /> : null}
      </div>
    </Link>
  );
}
