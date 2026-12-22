import Link from 'next/link';
import { Icon } from './icon.tsx';

const fa1 = (value: number) => value.toLocaleString('fa-IR', { maximumFractionDigits: 1 });

/** Five outlines with five filled stars over them, clipped to the score. */
function Stars({ value, size }: { value: number; size: 'xs' | 'sm' }) {
  const five = (weight: 'regular' | 'fill') => [1, 2, 3, 4, 5].map((star) => <Icon key={star} name="star" size={size} weight={weight} />);
  return (
    <span className="hz-rating__stars" aria-hidden="true">
      {five('regular')}
      <span className="hz-rating__fill" style={{ ['--rating-fill' as string]: Math.round((value / 5) * 100) + '%' }}>
        {five('fill')}
      </span>
    </span>
  );
}

/** One review's own score: the stars and nothing else to read twice. */
export function ReviewStars({ value }: { value: number }) {
  return (
    <span className="hz-rating" role="img" aria-label={'امتیاز ' + fa1(value) + ' از ۵'}>
      <Stars value={value} size="xs" />
    </span>
  );
}

/**
 * DS *Rating* (display): five-star bar filled to the score, «۴٫۶ از ۵ (۹۳ نظر)».
 * With no reviews it says so instead of drawing empty stars as a score.
 */
export function Rating({
  value,
  count,
  href,
  size = 'sm',
  testId,
}: {
  value: number;
  count: number;
  href?: string;
  size?: 'sm' | 'md';
  testId?: string;
}) {
  if (count === 0) {
    return (
      <span className="hz-rating hz-rating--none" data-testid={testId}>
        هنوز نظری ثبت نشده است
      </span>
    );
  }
  const label = 'امتیاز ' + fa1(value) + ' از ۵، ' + count.toLocaleString('fa-IR') + ' نظر';
  const body = (
    <>
      <Stars value={value} size={size === 'md' ? 'sm' : 'xs'} />
      <span className="hz-rating__value">{fa1(value)}</span>
      <span className="hz-rating__max">از ۵</span>
      <span className="hz-rating__count">{'(' + count.toLocaleString('fa-IR') + ' نظر)'}</span>
    </>
  );
  const className = size === 'md' ? 'hz-rating hz-rating--md' : 'hz-rating';
  return href ? (
    <Link className={className} href={href} aria-label={label + '؛ رفتن به نظرها'} style={{ textDecoration: 'none' }} data-testid={testId}>
      {body}
    </Link>
  ) : (
    <span className={className} role="img" aria-label={label} data-testid={testId}>
      {body}
    </span>
  );
}

/** «۴٫۶ ★★★★☆ بر پایه ۹۳ نظر» — the summary at the top of the reviews card. */
export function RatingSummary({ value, count }: { value: number; count: number }) {
  return (
    <div className="hz-rating-summary" role="img" aria-label={'امتیاز ' + fa1(value) + ' از ۵ بر پایه ' + count.toLocaleString('fa-IR') + ' نظر'}>
      <span className="hz-rating-summary__value">{fa1(value)}</span>
      <Stars value={value} size="sm" />
      <span className="hz-rating-summary__count">{'از ۵، بر پایه ' + count.toLocaleString('fa-IR') + ' نظر'}</span>
    </div>
  );
}
