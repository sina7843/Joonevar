/**
 * What else a reader might open from here.
 *
 * Every list is built from published records only, and a record never appears
 * beside itself. When there is nothing related, the caller gets an empty list
 * and shows nothing: a column of filler is worse than a narrower page.
 */
import { and, desc, eq, isNull, lte, ne, sql } from 'drizzle-orm';
import type { DbClient } from '../db/client.ts';
import { contentItems } from '../db/schema/content.ts';
import { readMinutes } from '../content/model.ts';
import { centres, centreTypes } from '../db/schema/vets.ts';

export interface RelatedItem {
  readonly href: string;
  readonly titleFa: string;
  readonly noteFa: string | null;
  readonly imageFileId: string | null;
  readonly imageAltFa: string | null;
  /** «۶ دقیقه مطالعه، ۵ مهر ۱۴۰۵» for reading (DS RelatedColumn, CMPB-125). */
  readonly metaFa?: string | null;
}

const CONTENT_PATH: Record<string, string> = {
  ARTICLE: '/articles/',
  NEWS: '/news/',
  ANNOUNCEMENT: '/announcements/',
};

const KIND_FA: Record<string, string> = { ARTICLE: 'آموزش', NEWS: 'خبر', ANNOUNCEMENT: 'اطلاعیه' };

/** Visible content: the category of the page being read first (KPUB-019), then newest; optionally one kind. */
export async function relatedContent(
  database: DbClient,
  options: { excludeId?: string; kind?: 'ARTICLE' | 'NEWS' | 'ANNOUNCEMENT'; limit?: number; now?: Date } = {},
): Promise<RelatedItem[]> {
  const now = options.now ?? new Date();
  const rows = await database
    .select({
      id: contentItems.id,
      kind: contentItems.kind,
      slug: contentItems.slug,
      titleFa: contentItems.titleFa,
      imageFileId: contentItems.imageFileId,
      imageAltFa: contentItems.imageAltFa,
      publishAt: contentItems.publishAt,
      bodyFa: contentItems.bodyFa,
    })
    .from(contentItems)
    .where(
      and(
        eq(contentItems.status, 'PUBLISHED'),
        lte(contentItems.publishAt, now),
        options.kind ? eq(contentItems.kind, options.kind) : undefined,
        options.excludeId ? ne(contentItems.id, options.excludeId) : undefined,
      ),
    )
    .orderBy(
      ...(options.excludeId
        ? [sql`(${contentItems.categoryId} = (select c.category_id from content_item c where c.id = ${options.excludeId})) desc nulls last`]
        : []),
      desc(contentItems.publishAt),
    )
    .limit(options.limit ?? 4);

  return rows.map((row) => ({
    href: (CONTENT_PATH[row.kind] ?? '/articles/') + row.slug,
    titleFa: row.titleFa,
    noteFa: KIND_FA[row.kind] ?? null,
    imageFileId: row.imageFileId,
    imageAltFa: row.imageAltFa,
    metaFa:
      readMinutes(row.bodyFa ?? '').toLocaleString('fa-IR') +
      ' دقیقه مطالعه' +
      (row.publishAt ? '، ' + new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Tehran' }).format(row.publishAt) : ''),
  }));
}

/**
 * Centres a visitor may want next.
 *
 * The same kind of centre first, then the rest by name. A centre keeps its city
 * on its branches rather than on itself, so proximity is not what this list can
 * promise, and it does not pretend to.
 */
export async function similarCentres(
  database: DbClient,
  options: { excludeId?: string; excludeSlug?: string; typeCode?: string | null; limit?: number } = {},
): Promise<RelatedItem[]> {
  const limit = options.limit ?? 4;
  const rows = await database
    .select({
      id: centres.id,
      slug: centres.publicSlug,
      nameFa: centres.displayNameFa,
      typeFa: centreTypes.nameFa,
      typeCode: centres.typeCode,
      imageFileId: centres.imageFileId,
      imageAltFa: centres.imageAltFa,
    })
    .from(centres)
    .leftJoin(centreTypes, eq(centreTypes.code, centres.typeCode))
    .where(
      and(
        eq(centres.publicStatus, 'PUBLISHED'),
        isNull(centres.mergedIntoCentreId),
        options.excludeId ? ne(centres.id, options.excludeId) : undefined,
      ),
    );

  // A centre records its city on its branches, not on itself, so «مشابه» here
  // means the same kind of centre; the branch city is shown on the centre page.
  const score = (row: (typeof rows)[number]) => (options.typeCode && row.typeCode === options.typeCode ? 1 : 0);

  return rows
    .filter((row) => row.slug !== null && row.slug !== options.excludeSlug)
    .sort((a, b) => score(b) - score(a) || a.nameFa.localeCompare(b.nameFa, 'fa'))
    .slice(0, limit)
    .map((row) => ({
      href: '/centers/' + row.slug,
      titleFa: row.nameFa,
      noteFa: row.typeFa ?? null,
      imageFileId: row.imageFileId,
      imageAltFa: row.imageAltFa,
    }));
}

/**
 * Veterinarians a visitor may want next.
 *
 * Built on the directory's own published query rather than a second one, so a
 * profile that is hidden, unowned or merged is excluded here for exactly the
 * reasons it is excluded there.
 */
export async function similarVets(
  database: DbClient,
  options: { excludeSlug?: string; limit?: number } = {},
): Promise<RelatedItem[]> {
  const limit = options.limit ?? 4;
  const { publishedVets } = await import('../vets/directory.ts');
  const result = await publishedVets(database, { page: 1, pageSize: limit + 1 });
  return result.items
    .filter((vet) => vet.slug !== options.excludeSlug)
    .slice(0, limit)
    .map((vet) => ({
      href: '/veterinarians/' + vet.slug,
      titleFa: vet.nameFa,
      noteFa: vet.headlineFa ?? (vet.specialtiesFa.length > 0 ? vet.specialtiesFa[0]! : null),
      imageFileId: vet.imageFileId,
      imageAltFa: vet.imageAltFa,
    }));
}

/**
 * Other breed pages. Built on the breed bank's published query, so a draft,
 * archived or merged breed never appears here.
 */
export async function similarBreeds(
  database: DbClient,
  options: { excludeSlug?: string; limit?: number } = {},
): Promise<RelatedItem[]> {
  const limit = options.limit ?? 4;
  const { publishedBreeds } = await import('../breeds/service.ts');
  const result = await publishedBreeds(database, { page: 1, pageSize: limit + 1 });
  return result.items
    .filter((breed) => breed.slug !== options.excludeSlug)
    .slice(0, limit)
    .map((breed) => ({
      href: '/breeds/' + breed.slug,
      titleFa: breed.nameFa,
      noteFa: breed.groupNameFa,
      imageFileId: breed.imageFileId,
      imageAltFa: breed.imageAltFa,
    }));
}

export const hasAny = (...lists: readonly RelatedItem[][]): boolean => lists.some((list) => list.length > 0);
