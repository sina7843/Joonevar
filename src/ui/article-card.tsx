import Link from 'next/link';
import { Icon } from './icon.tsx';
import { RecordImage } from './record-image.tsx';

const DATE_FA = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'long', timeZone: 'Asia/Tehran' });

/**
 * DS *ArticleCard* (`.hz-article`, CMPA1-021): optional photo, a category tag,
 * the title as h3, a two-line summary and the publish date. `feature` is the
 * lead of a list; without an image it is the cream text card used for club
 * and association posts. One link, one accessible name (the card's title).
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
  /** The category, as a neutral tag after the kind. */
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
    : 'hz-card hz-card--feature hz-card--interactive hz-article h-full';
  return (
    <Link href={href} className={className} data-testid={testId}>
      {image ? <RecordImage variant={feature ? 'banner' : horizontal ? '4x3' : '3x2'} fileId={image.fileId} altFa={image.altFa} priority={priority} /> : null}
      <div className="hz-article__body">
        <span className="flex flex-wrap gap-xs">
          <span className="hz-tag">{tag}</span>
          {category ? <span className="hz-tag hz-tag--neutral">{category}</span> : null}
        </span>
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
