import Link from 'next/link';
import { Icon } from './icon.tsx';
import { RecordImage } from './record-image.tsx';

const DATE_FA = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'long', timeZone: 'Asia/Tehran' });

/**
 * DS *ArticleCard* (`.hz-article`, CMPA1-021, CMPA1-022): a 16:9 photo with
 * the kind tag on it, the category as a kicker, the title as h3, a two-line
 * summary and the publish date. `feature` is the lead of a list, `horizontal`
 * the compact row with a 4:3 photo at its start; without an image it is a
 * white text card (club and association posts). One link, one accessible name.
 */
export function ArticleCard({
  href,
  title,
  summary,
  tag,
  category,
  image,
  date,
  readMinutes,
  feature = false,
  horizontal = false,
  priority = false,
  testId,
}: {
  href: string;
  title: string;
  summary?: string | null;
  /** The brand tag: the content kind («مقاله», «خبر», «آموزش»), never the category (CMPA1-044). */
  tag: string;
  /** The category: a kicker above the title under a photo, a neutral tag otherwise. */
  category?: string | null;
  /** `undefined` draws a text card; `{ fileId: null }` draws the empty photo frame. */
  image?: { fileId: string | null; altFa: string | null };
  date?: Date | null;
  /** DS ReadTime «۴ دقیقه مطالعه». */
  readMinutes?: number;
  feature?: boolean;
  /** A compact row: small photo at the start, no summary (FeaturedList). */
  horizontal?: boolean;
  priority?: boolean;
  testId?: string;
}) {
  const className = image
    ? horizontal
      ? 'hz-article hz-article--horizontal'
      : (feature ? 'hz-article hz-article--feature' : 'hz-article') + ' hz-card--interactive h-full'
    : 'hz-card hz-card--interactive hz-article h-full';
  const tagOnMedia = image !== undefined && !horizontal;
  return (
    <Link href={href} className={className} data-testid={testId}>
      {image ? (
        <RecordImage variant={horizontal ? '4x3' : 'banner'} fileId={image.fileId} altFa={image.altFa} priority={priority}>
          {tagOnMedia ? <span className="hz-tag hz-tag--on-media">{tag}</span> : null}
        </RecordImage>
      ) : null}
      <div className="hz-article__body">
        {tagOnMedia ? (
          category ? <span className="hz-article__kicker">{category}</span> : null
        ) : (
          <span className="flex flex-wrap gap-xs">
            <span className="hz-tag">{tag}</span>
            {category ? <span className="hz-tag hz-tag--neutral">{category}</span> : null}
          </span>
        )}
        <h3 className="hz-article__title">{title}</h3>
        {summary && !horizontal ? <p className="hz-article__summary">{summary}</p> : null}
        {date || readMinutes ? (
          <div className="hz-meta">
            {readMinutes ? (
              <span className="hz-meta__item">
                <Icon name="clock" size="xs" />
                {readMinutes.toLocaleString('fa-IR') + ' دقیقه مطالعه'}
              </span>
            ) : null}
            {date ? (
              <time className="hz-meta__item" dateTime={date.toISOString()}>
                {DATE_FA.format(date)}
              </time>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
