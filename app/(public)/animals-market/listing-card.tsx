import Link from 'next/link';
import { Icon } from '../../../src/ui/icon.tsx';
import { RecordImage } from '../../../src/ui/record-image.tsx';
import { Price } from '../../../src/ui/price.tsx';
import { StatusBadge } from '../../../src/ui/status.tsx';
import type { PublicListingCard } from '../../../src/marketplace/public-listings.ts';
import { PROMOTED_LABEL_FA } from '../../../src/marketplace/discovery-model.ts';
import { SELLER_KIND_FA } from '../../../src/marketplace/listing-eligibility.ts';

const fa = (value: number | bigint): string => value.toLocaleString('fa-IR');
const SEX_FA: Record<string, string> = { MALE: 'نر', FEMALE: 'ماده' };

/** «۴ ماهه» under a year, «۲ ساله» after; nothing without a birth date (DS ListingCard meta, CMPA2-037). */
export function ageFa(birthDate: string | null, now: Date = new Date()): string | null {
  if (!birthDate) return null;
  const born = new Date(birthDate + 'T00:00:00Z');
  const months = (now.getUTCFullYear() - born.getUTCFullYear()) * 12 + (now.getUTCMonth() - born.getUTCMonth()) - (now.getUTCDate() < born.getUTCDate() ? 1 : 0);
  if (months < 0) return null;
  if (months < 1) return 'زیر یک ماه';
  return months < 12 ? fa(months) + ' ماهه' : fa(Math.floor(months / 12)) + ' ساله';
}

/**
 * DS *PriceDisplay* for an advert: the amount in Persian digits and «تومان».
 * A negotiable advert shows «قیمت توافقی» and no amount (as before); a missing
 * amount is «تعیین‌نشده», never ۰.
 */
export function ListingPrice({ mode, amount, size = 'md', testId }: { mode: string | null; amount: bigint | null; size?: 'sm' | 'md' | 'lg'; testId?: string }) {
  // Decision 7g: always the amount + «قابل مذاکره» (`mode` is kept for old callers).
  void mode;
  return <Price toman={amount} modeFa="قابل مذاکره" unsetFa="قیمت ثبت نشده" size={size} testId={testId} />;
}

/** DS *ListingCard* (`.hz-listing`): 4:3 photo, title, breed/sex, price, city, seller kind. */
export function ListingCard({ card, testId }: { card: PublicListingCard; testId?: string }) {
  return (
    <Link href={card.path} className="hz-listing hz-card--interactive h-full" data-testid={testId}>
      <RecordImage fileId={card.coverFileId} altFa={card.coverAltFa} variant="4x3" />
      <div className="hz-listing__body">
        {card.promoted || card.reserved ? (
          <span className="flex flex-wrap gap-xs">
            {card.promoted ? (
              <StatusBadge tone="warning" size="sm">
                <span data-testid={'market-ad-label-' + card.id}>{PROMOTED_LABEL_FA}</span>
              </StatusBadge>
            ) : null}
            {card.reserved ? <StatusBadge status="RESERVED" size="sm" /> : null}
          </span>
        ) : null}
        <h3 className="hz-listing__title line-clamp-2">{card.titleFa}</h3>
        <span className="hz-listing__meta">
          {[card.breedFa, card.sex ? SEX_FA[card.sex] : null, ageFa(card.birthDate)].filter(Boolean).join('، ') || '—'}
        </span>
        <ListingPrice mode={card.priceMode} amount={card.priceToman} />
        {card.placeFa ? (
          <span className="hz-listing__meta hz-meta__item">
            <Icon name="mapPin" size="xs" />
            {card.placeFa}
          </span>
        ) : null}
        <span className="hz-listing__meta hz-meta__item">
          <Icon name="storefront" size="xs" />
          {[SELLER_KIND_FA[card.sellerKind as 'OWNER' | 'KENNEL'], card.pedigreeIssued ? 'شجره‌نامه دارد' : null, card.parentageFinal ? 'تست اصالت دارد' : null]
            .filter(Boolean)
            .join('، ')}
        </span>
      </div>
    </Link>
  );
}
