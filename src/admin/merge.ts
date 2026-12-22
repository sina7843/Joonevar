/**
 * Merging duplicate directory records — Requirements-Phase-2 §21 (PROMPT-016).
 *
 * One service for the three Phase 2 directories, following the rule the breed
 * bank has used since PROMPT-003: the duplicate row is never deleted. It keeps
 * its history and its public address, that address points at the primary
 * record, and the change itself is audited with its reason so it can be
 * reviewed afterwards.
 *
 * The lists stop showing a merged record (its `published…` query excludes it),
 * while its own page still resolves — that is what makes the redirect real
 * rather than a broken link.
 */
import { and, eq, isNotNull, isNull } from 'drizzle-orm';
import type { Database, DbClient } from '../db/client.ts';
import { centres, centreTypes, vetProfiles } from '../db/schema/vets.ts';
import { communities } from '../db/schema/communities.ts';
import { cities } from '../db/schema/geography.ts';
import { COMMUNITY_KIND_FA, COMMUNITY_SCOPE_FA } from '../communities/model.ts';
import { recordAudit } from '../audit/service.ts';
import { conflict, forbidden, notFound, validation } from '../domain/errors.ts';
import type { Actor } from '../authz/actor.ts';
import { MERGE_KIND_FA, choiceProblem, isMergeKind, mergeProblem, type MergeFieldRow, type MergeKind } from './merge-model.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STALE = 'این رکورد هم‌زمان تغییر کرده است؛ صفحه را دوباره باز کنید.';

function assertSuperadmin(actor: Actor): void {
  if (actor.context !== 'SUPERADMIN') throw forbidden('ادغام رکورد تکراری فقط از محیط سوپرادمین ممکن است.');
}

/** What each directory calls its own columns; everything else is shared. */
const TABLES = {
  VET: {
    table: vetProfiles,
    id: vetProfiles.id,
    name: vetProfiles.displayNameFa,
    slug: vetProfiles.publicSlug,
    version: vetProfiles.version,
    mergedInto: vetProfiles.mergedIntoProfileId,
    /** The column's own key: an update must name it, not the select alias. */
    column: 'mergedIntoProfileId',
    targetType: 'VET_PROFILE',
    action: 'VET_PROFILE_MERGED',
  },
  CENTRE: {
    table: centres,
    id: centres.id,
    name: centres.displayNameFa,
    slug: centres.publicSlug,
    version: centres.version,
    mergedInto: centres.mergedIntoCentreId,
    column: 'mergedIntoCentreId',
    targetType: 'CENTRE',
    action: 'CENTRE_MERGED',
  },
  COMMUNITY: {
    table: communities,
    id: communities.id,
    name: communities.displayNameFa,
    slug: communities.publicSlug,
    version: communities.version,
    mergedInto: communities.mergedIntoCommunityId,
    column: 'mergedIntoCommunityId',
    targetType: 'COMMUNITY',
    action: 'COMMUNITY_MERGED',
  },
} as const;

/**
 * What the comparison shows for each directory. Locked rows are never taken
 * from the duplicate: a council code or a licence was verified for one record,
 * and a veterinarian's phone is public only by that person's own consent.
 */
interface FieldSpec {
  readonly key: string;
  readonly labelFa: string;
  readonly locked?: boolean;
  readonly ltr?: boolean;
  /** Columns that only make sense together with this one. */
  readonly with?: readonly string[];
}
const FIELDS: Record<MergeKind, readonly FieldSpec[]> = {
  VET: [
    { key: 'displayNameFa', labelFa: 'نام نمایشی' },
    { key: 'headlineFa', labelFa: 'عنوان حرفه‌ای' },
    { key: 'listedCityId', labelFa: 'شهر' },
    { key: 'listedContactFa', labelFa: 'راه تماس یا نشانی' },
    { key: 'bioFa', labelFa: 'معرفی' },
    { key: 'experienceFa', labelFa: 'سابقه' },
    { key: 'councilCode', labelFa: 'کد نظام دامپزشکی', locked: true, ltr: true },
    { key: 'licenceCode', labelFa: 'شماره پروانه', locked: true, ltr: true },
    { key: 'phone', labelFa: 'تلفن', locked: true, ltr: true },
  ],
  CENTRE: [
    { key: 'displayNameFa', labelFa: 'نام مرکز' },
    { key: 'typeCode', labelFa: 'نوع مرکز' },
    { key: 'listedCityId', labelFa: 'شهر' },
    { key: 'listedContactFa', labelFa: 'راه تماس یا نشانی' },
    { key: 'phone', labelFa: 'تلفن', ltr: true },
    { key: 'websiteUrl', labelFa: 'وب‌سایت', ltr: true },
    { key: 'aboutFa', labelFa: 'معرفی' },
    { key: 'licenceNumber', labelFa: 'شماره پروانه', locked: true, ltr: true },
  ],
  COMMUNITY: [
    { key: 'displayNameFa', labelFa: 'نام' },
    { key: 'scope', labelFa: 'دامنه' },
    { key: 'cityId', labelFa: 'شهر', with: ['provinceCode'] },
    { key: 'contactPhone', labelFa: 'تلفن', ltr: true },
    { key: 'websiteUrl', labelFa: 'وب‌سایت', ltr: true },
    { key: 'membershipInfoFa', labelFa: 'روش عضویت' },
    { key: 'membershipUrl', labelFa: 'پیوند عضویت', ltr: true },
    { key: 'aboutFa', labelFa: 'معرفی' },
    { key: 'kind', labelFa: 'نوع', locked: true },
    { key: 'registrationNumber', labelFa: 'شماره ثبت', locked: true, ltr: true },
  ],
};

export interface MergeRecordRow {
  readonly id: string;
  readonly nameFa: string;
  readonly slug: string | null;
  readonly version: number;
  readonly mergedIntoId: string | null;
}

async function rowById(database: DbClient, kind: MergeKind, id: string): Promise<MergeRecordRow | null> {
  if (!UUID.test(id)) return null;
  const t = TABLES[kind];
  const [row] = await database
    .select({ id: t.id, nameFa: t.name, slug: t.slug, version: t.version, mergedIntoId: t.mergedInto })
    .from(t.table)
    .where(eq(t.id, id))
    .limit(1);
  return row ?? null;
}

/**
 * The records an operator may choose from: everything that is not already a
 * duplicate. A record other duplicates point at stays in the list, because it
 * is a perfectly good primary.
 */
export async function mergeCandidates(database: DbClient, actor: Actor, kind: string): Promise<MergeRecordRow[]> {
  assertSuperadmin(actor);
  if (!isMergeKind(kind)) throw validation('نوع رکورد را انتخاب کنید.');
  const t = TABLES[kind];
  return database
    .select({ id: t.id, nameFa: t.name, slug: t.slug, version: t.version, mergedIntoId: t.mergedInto })
    .from(t.table)
    .where(isNull(t.mergedInto))
    .orderBy(t.name);
}

/** Records already marked duplicate, so the panel can show what was merged and where. */
export async function mergedRecords(database: DbClient, actor: Actor, kind: string) {
  assertSuperadmin(actor);
  if (!isMergeKind(kind)) throw validation('نوع رکورد را انتخاب کنید.');
  const t = TABLES[kind];
  const merged = await database
    .select({ id: t.id, nameFa: t.name, slug: t.slug, version: t.version, mergedIntoId: t.mergedInto })
    .from(t.table)
    .where(isNotNull(t.mergedInto))
    .orderBy(t.name);
  return Promise.all(
    merged.map(async (row) => ({ ...row, primary: await rowById(database, kind, row.mergedIntoId!) })),
  );
}

type RawRow = Readonly<Record<string, unknown>>;

async function rawById(database: DbClient, kind: MergeKind, id: string): Promise<RawRow | null> {
  if (!UUID.test(id)) return null;
  const t = TABLES[kind];
  const [row] = await database.select().from(t.table).where(eq(t.id, id)).limit(1);
  return (row as RawRow | undefined) ?? null;
}

const textOf = (row: RawRow, key: string): string | null => {
  const value = row[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
};

async function fieldRows(database: DbClient, kind: MergeKind, kept: RawRow, duplicate: RawRow): Promise<MergeFieldRow[]> {
  const labelOf = async (key: string, value: string | null): Promise<string | null> => {
    if (value === null) return null;
    if (key === 'listedCityId' || key === 'cityId') {
      const [city] = await database.select({ nameFa: cities.nameFa }).from(cities).where(eq(cities.id, value)).limit(1);
      return city?.nameFa ?? null;
    }
    if (key === 'typeCode') {
      const [type] = await database.select({ nameFa: centreTypes.nameFa }).from(centreTypes).where(eq(centreTypes.code, value)).limit(1);
      return type?.nameFa ?? null;
    }
    if (key === 'scope') return COMMUNITY_SCOPE_FA[value as keyof typeof COMMUNITY_SCOPE_FA];
    if (key === 'kind') return COMMUNITY_KIND_FA[value as keyof typeof COMMUNITY_KIND_FA];
    return value;
  };
  return Promise.all(
    FIELDS[kind].map(async (spec): Promise<MergeFieldRow> => {
      const a = textOf(kept, spec.key);
      const b = textOf(duplicate, spec.key);
      const [keptFa, duplicateFa] = await Promise.all([labelOf(spec.key, a), labelOf(spec.key, b)]);
      return {
        key: spec.key,
        labelFa: spec.labelFa,
        state: spec.locked ? 'LOCKED' : a === b ? 'SAME' : 'CHOOSE',
        kept: keptFa,
        duplicate: duplicateFa,
        preset: spec.locked || a === b ? null : a === null ? 'DUPLICATE' : b === null ? 'KEPT' : null,
        ltr: spec.ltr ?? false,
      };
    }),
  );
}

export interface MergePair {
  readonly kept: MergeRecordRow;
  readonly duplicate: MergeRecordRow;
  readonly fields: readonly MergeFieldRow[];
  /** Two different accounts manage the two records: their claim should be settled first. */
  readonly bothOwned: boolean;
}

/** The two chosen records side by side, or null when the pair is not two unmerged records of this kind. */
export async function mergePair(database: DbClient, actor: Actor, kind: MergeKind, primaryId: string, duplicateId: string): Promise<MergePair | null> {
  assertSuperadmin(actor);
  if (primaryId === duplicateId) return null;
  const [kept, duplicate, keptRaw, duplicateRaw] = await Promise.all([
    rowById(database, kind, primaryId),
    rowById(database, kind, duplicateId),
    rawById(database, kind, primaryId),
    rawById(database, kind, duplicateId),
  ]);
  if (!kept || !duplicate || !keptRaw || !duplicateRaw || kept.mergedIntoId || duplicate.mergedIntoId) return null;
  const ownerKey = kind === 'VET' ? 'accountId' : 'ownerAccountId';
  const owners = [textOf(keptRaw, ownerKey), textOf(duplicateRaw, ownerKey)];
  return {
    kept,
    duplicate,
    fields: await fieldRows(database, kind, keptRaw, duplicateRaw),
    bothOwned: owners[0] !== null && owners[1] !== null && owners[0] !== owners[1],
  };
}

export interface MergeInput {
  readonly kind: string;
  readonly duplicateId: string;
  readonly primaryId: string;
  readonly expectedVersion: number;
  readonly reason: string;
  /**
   * The value to keep for every field the records disagree on (DEC-0267).
   * Without it the primary keeps all of its own values.
   */
  readonly choices?: Readonly<Record<string, string>>;
  /** The primary's version the choices were made against; required with `choices`. */
  readonly expectedPrimaryVersion?: number;
}

/**
 * Mark one record a duplicate of another.
 *
 * Everything §21 asks for happens here: the duplicate keeps its row and its
 * address (the redirect), its relations are untouched (nothing is moved), the
 * audit entry carries the previous value and the reason (the history and the
 * review), and the guards keep a redirect one hop deep.
 */
export async function mergeRecord(database: Database, actor: Actor, input: MergeInput): Promise<MergeRecordRow> {
  assertSuperadmin(actor);
  if (!isMergeKind(input.kind)) throw validation('نوع رکورد را انتخاب کنید.');
  const kind: MergeKind = input.kind;
  const t = TABLES[kind];

  return database.transaction(async (tx) => {
    const duplicate = await rowById(tx, kind, input.duplicateId);
    const primary = await rowById(tx, kind, input.primaryId);
    if (duplicate === null || primary === null) throw notFound(MERGE_KIND_FA[kind] + ' پیدا نشد.');
    if (duplicate.version !== input.expectedVersion) throw conflict(STALE);

    const [dependent] = await tx
      .select({ id: t.id })
      .from(t.table)
      .where(eq(t.mergedInto, duplicate.id))
      .limit(1);

    const problem = mergeProblem({
      duplicateId: duplicate.id,
      primaryId: primary.id,
      duplicateAlreadyMerged: duplicate.mergedIntoId !== null,
      primaryAlreadyMerged: primary.mergedIntoId !== null,
      duplicateHasDependents: dependent !== undefined,
      reason: input.reason,
    });
    if (problem) throw validation(problem);

    if (input.choices) await applyChoices(tx, actor, kind, primary, duplicate, input);

    // The patch names the table's own column; `mergedIntoId` is only the alias
    // these three directories are read through.
    const patch: Record<string, unknown> = {
      [t.column]: primary.id,
      version: duplicate.version + 1,
      updatedAt: new Date(),
    };
    const [updated] = await tx
      .update(t.table)
      .set(patch as never)
      .where(and(eq(t.id, duplicate.id), eq(t.version, duplicate.version)))
      .returning({ id: t.id, nameFa: t.name, slug: t.slug, version: t.version, mergedIntoId: t.mergedInto });
    if (!updated) throw conflict(STALE);

    await recordAudit(tx, actor, {
      action: t.action,
      targetType: t.targetType,
      targetId: updated.id,
      targetVersion: updated.version,
      before: { mergedIntoId: null },
      after: { mergedIntoId: primary.id, primaryNameFa: primary.nameFa, primarySlug: primary.slug },
      reason: input.reason.trim(),
    });
    return updated;
  });
}

/** Write the values taken from the duplicate onto the primary, with their own audit entry. */
async function applyChoices(tx: DbClient, actor: Actor, kind: MergeKind, primary: MergeRecordRow, duplicate: MergeRecordRow, input: MergeInput) {
  if (primary.version !== input.expectedPrimaryVersion) throw conflict(STALE);
  const t = TABLES[kind];
  const kept = (await rawById(tx, kind, primary.id))!;
  const other = (await rawById(tx, kind, duplicate.id))!;
  const rows = await fieldRows(tx, kind, kept, other);
  const problem = choiceProblem(rows, input.choices!);
  if (problem) throw validation(problem);

  const taken = rows.filter((row) => row.state === 'CHOOSE' && input.choices![row.key] === 'DUPLICATE');
  if (taken.length === 0) return;
  const columns = taken.flatMap((row) => [row.key, ...(FIELDS[kind].find((spec) => spec.key === row.key)?.with ?? [])]);
  const [updated] = await tx
    .update(t.table)
    .set({ ...Object.fromEntries(columns.map((key) => [key, other[key]])), version: primary.version + 1, updatedAt: new Date() } as never)
    .where(and(eq(t.id, primary.id), eq(t.version, primary.version)))
    .returning({ version: t.version });
  if (!updated) throw conflict(STALE);
  await recordAudit(tx, actor, {
    action: t.action + '_FIELDS',
    targetType: t.targetType,
    targetId: primary.id,
    targetVersion: updated.version,
    before: Object.fromEntries(taken.map((row) => [row.key, row.kept])),
    after: { ...Object.fromEntries(taken.map((row) => [row.key, row.duplicate])), takenFromId: duplicate.id },
    reason: input.reason.trim(),
  });
}

/** The primary a merged record points at, for the canonical of its public page. */
export async function primaryOf(
  database: DbClient,
  kind: MergeKind,
  mergedIntoId: string | null,
): Promise<{ slug: string; nameFa: string } | null> {
  if (mergedIntoId === null) return null;
  const row = await rowById(database, kind, mergedIntoId);
  return row === null || row.slug === null ? null : { slug: row.slug, nameFa: row.nameFa };
}
