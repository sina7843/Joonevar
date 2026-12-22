import Link from 'next/link';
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
  image,
  date,
  feature = false,
  priority = false,
  testId,
}: {
  href: string;
  title: string;
  summary?: string | null;
  tag: string;
  /** `undefined` draws a text card; `{ fileId: null }` draws the empty photo frame. */
  image?: { fileId: string | null; altFa: string | null };
  date?: Date | null;
  feature?: boolean;
  priority?: boolean;
  testId?: string;
}) {
  const className = image
    ? (feature ? 'hz-article hz-article--feature' : 'hz-article') + ' hz-card--interactive h-full'
    : 'hz-card hz-card--feature hz-card--interactive hz-article h-full';
  return (
    <Link href={href} className={className} data-testid={testId}>
      {image ? <RecordImage variant={feature ? 'banner' : '3x2'} fileId={image.fileId} altFa={image.altFa} priority={priority} /> : null}
      <div className="hz-article__body">
        <span className="hz-tag">{tag}</span>
        <h3 className="hz-article__title">{title}</h3>
        {summary ? <p className="hz-article__summary">{summary}</p> : null}
        {date ? (
          <div className="hz-meta">
            <time className="hz-meta__item" dateTime={date.toISOString()}>
              {DATE_FA.format(date)}
            </time>
          </div>
        ) : null}
      </div>
    </Link>
  );
}
