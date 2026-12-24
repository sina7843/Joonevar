/**
 * «درخواست‌های من» — every case this account is a party to, whatever its kind
 * (DS P05 `/requests`, K2 `#h-rq`; KUSR-007, KUSR-050).
 *
 * Each kind keeps its own record, service and route; this only reads them into
 * one shape. The next actor is stated by each kind's own rule and is null once
 * nobody has a move, so a closed case never names an invented owner (CMPA1-014).
 */
import { desc, eq, inArray } from 'drizzle-orm';
import type { DbClient } from '../db/client.ts';
import type { Actor } from '../authz/actor.ts';
import { animals, foreignPedigreeCases } from '../db/schema/animals.ts';
import { paymentBatches, paymentItems } from '../db/schema/billing.ts';
import { geneticsReceiptItems } from '../db/schema/genetics.ts';
import { parentageAppeals } from '../db/schema/pedigree.ts';
import { toman } from '../domain/money.ts';
import { SERVICE_TYPE_FA } from '../domain/referral.ts';
import { issuanceBatchesOfOwner } from '../documents/pedigree.ts';
import { sheetBatchesOfOwner } from '../documents/registration-sheet.ts';
import { receiptsOfOwner } from '../genetics/service.ts';
import { kennelOfOwner } from '../kennels/service.ts';
import { permitOwner } from '../mating/owner.ts';
import { permitsOfParty } from '../mating/permits.ts';
import { listOwnerRequests } from '../vets/visits.ts';

export type CaseOwner = 'USER' | 'VET' | 'ASSOCIATION' | 'GENETICS_CENTRE' | 'COUNTERPARTY';

export interface MyCase {
  /** `kind:id`, unique across kinds. */
  readonly key: string;
  readonly titleFa: string;
  /** The code the person can quote; null where the record has none (GAPS #33). */
  readonly code: string | null;
  /** «حیوان: تارا» or «رعد × لونا». */
  readonly subjectFa: string;
  readonly status: string;
  readonly owner: CaseOwner | null;
  readonly deadline: Date | null;
  /** The reviewer's reason, only while a correction is asked for. */
  readonly noteFa: string | null;
  /** What is waiting to be paid, only while the payment is this person's move. */
  readonly amountToman: bigint | null;
  readonly updatedAt: Date;
  readonly href: string;
}

const rank = (row: MyCase) => (row.owner === 'USER' ? 2 : row.owner === null ? 0 : 1);

/** The person's own moves, then what others are working on, then closed; inside each the nearest deadline, then the latest change. */
export function caseOrder(a: MyCase, b: MyCase): number {
  return (
    rank(b) - rank(a) ||
    // MAX, not Infinity: two undated rows must compare as 0, not NaN.
    (a.deadline?.getTime() ?? Number.MAX_SAFE_INTEGER) - (b.deadline?.getTime() ?? Number.MAX_SAFE_INTEGER) ||
    b.updatedAt.getTime() - a.updatedAt.getTime()
  );
}

const reviewOwner = (status: string, reviewer: CaseOwner): CaseOwner | null =>
  status === 'UNDER_REVIEW' || status === 'SUBMITTED'
    ? reviewer
    : status === 'DRAFT' || status === 'READY_TO_SUBMIT' || status === 'NEEDS_CORRECTION'
      ? 'USER'
      : null;

const correction = (status: string, reason: string | null) => (status === 'NEEDS_CORRECTION' ? reason : null);

export async function myCases(database: DbClient, actor: Actor): Promise<readonly MyCase[]> {
  const [visits, sheets, pedigrees, receipts, permits, kennel, foreign, appeals] = await Promise.all([
    listOwnerRequests(database, actor),
    sheetBatchesOfOwner(database, actor),
    issuanceBatchesOfOwner(database, actor),
    receiptsOfOwner(database, actor),
    permitsOfParty(database, actor),
    kennelOfOwner(database, actor.accountId),
    database
      .select({ row: foreignPedigreeCases, name: animals.name })
      .from(foreignPedigreeCases)
      .innerJoin(animals, eq(animals.id, foreignPedigreeCases.animalId))
      .where(eq(animals.ownerAccountId, actor.accountId)),
    database
      .select({ row: parentageAppeals, name: animals.name })
      .from(parentageAppeals)
      .innerJoin(animals, eq(animals.id, parentageAppeals.animalId))
      .where(eq(parentageAppeals.ownerAccountId, actor.accountId))
      .orderBy(desc(parentageAppeals.createdAt)),
  ]);

  // An `inArray` over nothing is not a query worth sending.
  const batchIds = [...sheets, ...pedigrees, ...permits.flatMap((p) => (p.batchId ? [{ id: p.batchId }] : []))].map((b) => b.id);
  const receiptIds = receipts.map((r) => r.id);
  const [items, receiptItems, permitBatches] = await Promise.all([
    batchIds.length === 0 ? [] : database.select().from(paymentItems).where(inArray(paymentItems.batchId, batchIds)),
    receiptIds.length === 0 ? [] : database.select().from(geneticsReceiptItems).where(inArray(geneticsReceiptItems.receiptId, receiptIds)),
    batchIds.length === 0
      ? []
      : database.select({ id: paymentBatches.id, status: paymentBatches.status }).from(paymentBatches).where(inArray(paymentBatches.id, batchIds)),
  ]);
  const animalIds = [
    ...new Set([
      ...items.filter((item) => item.targetType === 'ANIMAL').map((item) => item.targetId),
      ...receiptItems.map((item) => item.animalId),
      ...permits.flatMap((permit) => [permit.sireAnimalId, permit.damAnimalId]),
    ]),
  ];
  const names = new Map(
    animalIds.length === 0
      ? []
      : (await database.select({ id: animals.id, name: animals.name }).from(animals).where(inArray(animals.id, animalIds))).map(
          (row) => [row.id, row.name ?? 'بدون نام'] as const,
        ),
  );
  const nameOf = (id: string) => names.get(id) ?? 'بدون نام';
  const animalsFa = (list: readonly string[]) =>
    list.length === 0 ? 'حیوان: —' : list.length === 1 ? 'حیوان: ' + list[0] : 'حیوان‌ها: ' + list.join('، ');
  const total = (batchId: string) => items.filter((item) => item.batchId === batchId).reduce((sum, item) => sum + toman(item.amountToman), 0n);

  const paid = (titleFa: string, route: string, batches: readonly (typeof sheets)[number][]): MyCase[] =>
    batches.map((batch) => {
      const open = batch.status !== 'PAID';
      return {
        key: route + batch.id,
        titleFa,
        code: null,
        subjectFa: animalsFa(items.filter((item) => item.batchId === batch.id).map((item) => nameOf(item.targetId))),
        status: batch.status,
        owner: open ? 'USER' : null,
        deadline: null,
        noteFa: null,
        amountToman: open ? total(batch.id) : null,
        updatedAt: batch.updatedAt,
        href: route + batch.id,
      };
    });

  const all: MyCase[] = [
    ...visits.map((view): MyCase => {
      const { request, referral } = view;
      const owner = request.status === 'ACTIVE' ? 'USER' : request.status === 'CHECKED_IN' ? 'VET' : null;
      return {
        key: 'visit:' + request.id,
        titleFa: SERVICE_TYPE_FA[request.serviceType],
        code: referral?.code ?? null,
        subjectFa: 'حیوان: ' + (view.animalName ?? 'بدون نام'),
        status: view.expired ? 'EXPIRED' : request.status,
        owner,
        deadline: request.status === 'ACTIVE' ? (referral?.expiresAt ?? null) : null,
        noteFa: null,
        amountToman: null,
        updatedAt: request.updatedAt,
        href: '/requests/' + request.id,
      };
    }),
    ...paid('صدور برگه ثبتی', '/registration/', sheets),
    ...paid('صدور شجره‌نامه', '/pedigree/batch/', pedigrees),
    ...receipts.map((receipt): MyCase => ({
      key: 'receipt:' + receipt.id,
      titleFa: 'فیش مرکز ژنتیک',
      code: null,
      subjectFa: animalsFa([...new Set(receiptItems.filter((item) => item.receiptId === receipt.id).map((item) => nameOf(item.animalId)))]),
      status: receipt.status,
      owner: reviewOwner(receipt.status, 'GENETICS_CENTRE'),
      deadline: null,
      noteFa: correction(receipt.status, receipt.reasonFa),
      amountToman: null,
      updatedAt: receipt.updatedAt,
      href: '/pedigree/receipts/' + receipt.id,
    })),
    ...permits.map((permit): MyCase => {
      const owner = permitOwner(permit, actor.accountId);
      const unpaid = permitBatches.some((batch) => batch.id === permit.batchId && batch.status !== 'PAID');
      return {
        key: 'permit:' + permit.id,
        titleFa: 'مجوز جفت‌گیری',
        code: permit.permitNo,
        subjectFa: nameOf(permit.sireAnimalId) + ' × ' + nameOf(permit.damAnimalId),
        status: permit.status,
        owner,
        deadline: null,
        noteFa: correction(permit.status, permit.reasonFa),
        amountToman: owner === 'USER' && permit.batchId && unpaid ? total(permit.batchId) : null,
        updatedAt: permit.updatedAt,
        href: '/mating/permits/' + permit.id,
      };
    }),
    ...(kennel
      ? [
          {
            key: 'kennel:' + kennel.id,
            titleFa: 'ثبت کنل',
            code: null,
            subjectFa: 'کنل: ' + (kennel.nameFa ?? 'بدون نام'),
            status: kennel.status,
            owner: reviewOwner(kennel.status, 'ASSOCIATION'),
            deadline: null,
            noteFa: correction(kennel.status, kennel.reasonFa),
            amountToman: null,
            updatedAt: kennel.updatedAt,
            href: '/kennels/' + kennel.id,
          },
        ]
      : []),
    ...foreign.map(({ row, name }): MyCase => ({
      key: 'foreign:' + row.id,
      titleFa: 'بررسی شجره‌نامه خارجی',
      code: row.documentCode,
      subjectFa: 'حیوان: ' + (name ?? 'بدون نام'),
      status: row.status,
      owner: reviewOwner(row.status, 'ASSOCIATION'),
      deadline: null,
      noteFa: correction(row.status, row.reasonFa),
      amountToman: null,
      updatedAt: row.updatedAt,
      href: '/animals/' + row.animalId + '/foreign-pedigree',
    })),
    ...appeals.map(({ row, name }): MyCase => ({
      key: 'appeal:' + row.id,
      titleFa: 'اعتراض به نتیجه نسب',
      code: null,
      subjectFa: 'حیوان: ' + (name ?? 'بدون نام'),
      status: row.status,
      owner: reviewOwner(row.status, 'GENETICS_CENTRE'),
      deadline: null,
      noteFa: null,
      amountToman: null,
      updatedAt: row.updatedAt,
      href: '/pedigree/appeals/' + row.id,
    })),
  ];
  return all.sort(caseOrder);
}
