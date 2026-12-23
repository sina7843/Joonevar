/**
 * Audit writer — §23.3.
 *
 * Audit rows are written inside the same transaction as the change they
 * describe. Writing them afterwards would allow a committed change with no
 * trace, which is exactly what the audit requirement exists to prevent.
 */
import { and, desc, eq, gte, ilike, lt, sql, type SQL } from 'drizzle-orm';
import type { Database, DbClient } from '../db/client.ts';
import { auditEvents } from '../db/schema/core.ts';
import { profiles } from '../db/schema/identity.ts';
import type { Actor } from '../authz/actor.ts';
import { offsetOf, pageOf, type Page, type PageRequest } from '../domain/pagination.ts';

export interface AuditWrite {
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly targetVersion?: number | null;
  readonly before?: unknown;
  readonly after?: unknown;
  readonly reason?: string | null;
  readonly metadata?: Record<string, unknown> | null;
}

/**
 * Keys that must never reach the audit log or any other log (§23.3, security
 * rules). Redaction happens here so a caller cannot forget it.
 */
/**
 * Redaction lives in one place now (PROMPT-013).
 *
 * The rule an audit row needs is the same rule every other record needs, and
 * two implementations of it would eventually disagree. The shared one matches
 * by suffix rather than exact spelling and scans free text for numbers, so it
 * is strictly stronger than the list that used to be here; the marker is
 * unchanged, so rows written before today read the same as rows written after.
 */
import { redact } from '../security/redaction.ts';

export { redact };

export async function recordAudit(tx: DbClient, actor: Actor | null, event: AuditWrite): Promise<void> {
  await tx.insert(auditEvents).values({
    actorType: actor === null ? 'SYSTEM' : 'ACCOUNT',
    actorAccountId: actor?.accountId ?? null,
    actorContext: actor?.context ?? null,
    action: event.action,
    targetType: event.targetType,
    targetId: event.targetId,
    targetVersion: event.targetVersion ?? null,
    before: event.before === undefined ? null : redact(event.before),
    after: event.after === undefined ? null : redact(event.after),
    reason: event.reason ?? null,
    metadata: event.metadata ? (redact(event.metadata) as Record<string, unknown>) : null,
  });
}

export interface AuditRow {
  id: string;
  occurredAt: Date;
  actorType: 'ACCOUNT' | 'SYSTEM';
  actorAccountId: string | null;
  actorContext: string | null;
  action: string;
  targetType: string;
  targetId: string;
  targetVersion: number | null;
  before: unknown;
  after: unknown;
  reason: string | null;
}

/** History of one record, newest first. Callers are responsible for scoping the target to the actor. */
export async function auditTrail(
  database: Database,
  target: { targetType: string; targetId: string },
  request: PageRequest,
): Promise<Page<AuditRow>> {
  const where = and(eq(auditEvents.targetType, target.targetType), eq(auditEvents.targetId, target.targetId));
  const rows = await database
    .select()
    .from(auditEvents)
    .where(where)
    .orderBy(desc(auditEvents.occurredAt))
    .limit(request.pageSize)
    .offset(offsetOf(request));
  const [counted] = await database.select({ total: sql<string>`count(*)` }).from(auditEvents).where(where);
  return pageOf(rows as AuditRow[], Number(counted?.total ?? 0), request);
}

/** An audit row with the actor's name. For operations screens only: a member's page must not learn who handled a record. */
export interface AuditEntry extends AuditRow {
  readonly actorNameFa: string | null;
}

export interface AuditSearch {
  readonly targetType?: string | null;
  readonly targetId?: string | null;
  readonly action?: string | null;
  /** Part of the actor's first and last name. */
  readonly person?: string | null;
  /** Part of the subject's key or id. */
  readonly subject?: string | null;
  /** ISO civil days in Tehran, both inclusive; anything else is ignored. */
  readonly from?: string | null;
  readonly to?: string | null;
}

/** Midnight in Tehran at the start of an ISO day (`plus` days later), or null for a day that does not exist. */
function tehranDay(iso: string | null | undefined, plus = 0): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const utc = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(utc.getTime()) || utc.toISOString().slice(0, 10) !== iso) return null;
  // ponytail: Iran has kept +03:30 all year since 1401; earlier summers are an hour off, before this log began.
  return new Date(utc.getTime() + plus * 86_400_000 - 12_600_000);
}

const contains = (text: string) => '%' + text.trim().replace(/[\\%_]/g, '\\$&') + '%';

/** One page of the log with actor names, newest first; a page past the end is the last one. Callers check who may read it. */
export async function searchAudit(database: DbClient, filter: AuditSearch, request: PageRequest): Promise<Page<AuditEntry>> {
  const from = tehranDay(filter.from);
  const before = tehranDay(filter.to, 1);
  const conditions: SQL[] = [];
  if (filter.targetType) conditions.push(eq(auditEvents.targetType, filter.targetType));
  if (filter.targetId) conditions.push(eq(auditEvents.targetId, filter.targetId));
  if (filter.action) conditions.push(eq(auditEvents.action, filter.action));
  if (filter.person?.trim()) conditions.push(ilike(sql`${profiles.firstName} || ' ' || ${profiles.lastName}`, contains(filter.person)));
  if (filter.subject?.trim()) conditions.push(ilike(auditEvents.targetId, contains(filter.subject)));
  if (from) conditions.push(gte(auditEvents.occurredAt, from));
  if (before) conditions.push(lt(auditEvents.occurredAt, before));
  const where = and(...conditions);

  const [counted] = await database
    .select({ total: sql<string>`count(*)` })
    .from(auditEvents)
    .leftJoin(profiles, eq(profiles.accountId, auditEvents.actorAccountId))
    .where(where);
  const total = Number(counted?.total ?? 0);
  const page = { ...request, page: Math.min(request.page, Math.max(Math.ceil(total / request.pageSize), 1)) };
  const rows = await database
    .select({ event: auditEvents, firstName: profiles.firstName, lastName: profiles.lastName })
    .from(auditEvents)
    .leftJoin(profiles, eq(profiles.accountId, auditEvents.actorAccountId))
    .where(where)
    .orderBy(desc(auditEvents.occurredAt), desc(auditEvents.id))
    .limit(page.pageSize)
    .offset(offsetOf(page));
  return pageOf(
    rows.map(({ event, firstName, lastName }) => ({ ...event, actorNameFa: firstName ? firstName + ' ' + lastName : null })),
    total,
    page,
  );
}
