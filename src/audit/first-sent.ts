/**
 * When a waiting case was first sent (DS P09: age = now − first submission).
 *
 * `submitted_at` moves on every resubmission and a club has no such column, so
 * the time is read from the audit row that was written in the same transaction
 * as the first submission. A case with no such row (older or seeded data) falls
 * back to its own column.
 *
 * The outer table is named explicitly: drizzle drops the table name from column
 * references in a single-table select, and a bare "id" would then mean the
 * audit row's own id.
 */
import { sql, type SQL } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { auditEvents } from '../db/schema/core.ts';
import { foreignPedigreeCases } from '../db/schema/animals.ts';
import { communities } from '../db/schema/communities.ts';
import { geneticsReceipts } from '../db/schema/genetics.ts';
import { kycCases } from '../db/schema/identity.ts';
import { kennels } from '../db/schema/kennels.ts';
import { matingPermits } from '../db/schema/mating.ts';
import { vetProfessionalCases, vetProfessionalSubmissions } from '../db/schema/vets.ts';

const toDate = (value: unknown): Date => new Date(value as string);

const firstAudit = (table: PgTable, targetType: string, sent: SQL, fallback: string): SQL<Date | null> =>
  sql`coalesce((
    select min(e.occurred_at) from ${auditEvents} e
    where e.target_type = ${targetType} and e.target_id = ${table}.id::text and ${sent}
  ), ${table}.${sql.identifier(fallback)})`.mapWith(toDate) as SQL<Date | null>;

export const kycFirstSentAt = firstAudit(kycCases, 'KYC_CASE', sql`e.action = 'KYC_SUBMITTED'`, 'submitted_at');
export const kennelFirstSentAt = firstAudit(kennels, 'KENNEL', sql`e.action = 'KENNEL_SUBMITTED'`, 'submitted_at');
export const permitFirstSentAt = firstAudit(matingPermits, 'MATING_CASE', sql`e.action = 'MATING_PERMIT_SUBMITTED'`, 'submitted_at');
export const foreignFirstSentAt = firstAudit(foreignPedigreeCases, 'FOREIGN_PEDIGREE_CASE', sql`e.action = 'FOREIGN_PEDIGREE_SUBMITTED'`, 'submitted_at');
export const receiptFirstSentAt = firstAudit(geneticsReceipts, 'GENETICS_RECEIPT', sql`e.action = 'GENETICS_RECEIPT_SUBMITTED'`, 'submitted_at');
/** A club enters the queue when its lifecycle first moves to verification. */
export const clubFirstSentAt = firstAudit(
  communities,
  'COMMUNITY',
  sql`e.action = 'CLUB_LIFECYCLE_CHANGED' and e.after ->> 'lifecycle' = 'PENDING_VERIFICATION'`,
  'updated_at',
);
/** Vet cases keep every submitted version, so no audit row is needed. */
export const vetCaseFirstSentAt = sql`coalesce((
    select min(s.submitted_at) from ${vetProfessionalSubmissions} s where s.case_id = ${vetProfessionalCases}.id
  ), ${vetProfessionalCases}.updated_at)`.mapWith(toDate) as SQL<Date>;
