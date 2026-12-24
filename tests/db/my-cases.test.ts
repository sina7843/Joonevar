/** «درخواست‌های من»: every kind of case in one list, the owner's own moves first. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { caseOrder, myCases, type MyCase } from '../../src/cases/mine.ts';
import { myPayments } from '../../src/billing/receipts.ts';
import { paymentAttempts, paymentBatches, paymentItems } from '../../src/db/schema/billing.ts';
import { kennels } from '../../src/db/schema/kennels.ts';
import { withMatingCtx } from '../helpers/mating.ts';

test('the order is the person’s own move, then the nearest deadline, then the latest change', () => {
  const entry = (key: string, owner: MyCase['owner'], deadline: string | null, updated: string): MyCase => ({
    key, titleFa: '', code: null, subjectFa: '', status: 'ACTIVE', owner, deadline: deadline ? new Date(deadline) : null,
    noteFa: null, amountToman: null, updatedAt: new Date(updated), href: '/',
  });
  const sorted = [
    entry('closed', null, null, '2026-05-09'),
    entry('waiting', 'ASSOCIATION', null, '2026-05-08'),
    entry('late', 'USER', '2026-06-20', '2026-05-07'),
    entry('undated', 'USER', null, '2026-05-10'),
    entry('soon', 'USER', '2026-06-01', '2026-05-01'),
  ].sort(caseOrder);
  assert.deepEqual(sorted.map((row) => row.key), ['soon', 'late', 'undated', 'waiting', 'closed']);
});

test('an account sees its own sheet orders and kennel with the right next actor, and nobody else’s', async () => {
  await withMatingCtx({ mobilePrefix: '099909000', tmpPrefix: 'hamzist-cases-', councilCode: 'SYNTH-CASE-1', chipBase: 7_000_000 }, async (ctx) => {
    const db = ctx.testDb.db;
    const owner = ctx.first.actor;
    const before = await myCases(db, owner);
    const [batch] = await db
      .insert(paymentBatches)
      .values({ accountId: owner.accountId, service: 'REGISTRATION_SHEET', status: 'FAILED', resumeContext: { originRoute: '/registration/x' } })
      .returning();
    await db.insert(paymentItems).values({
      batchId: batch!.id, targetType: 'ANIMAL', targetId: randomUUID(), amountToman: '250000', settingKey: 'fee.registration_sheet_toman', settingVersion: 1,
    });
    await db.insert(paymentAttempts).values({ batchId: batch!.id, provider: 'SYNTHETIC', reference: 'HZP-CASE-TEST', amountRial: '2500000', status: 'FAILED' });
    const [kennel] = await db
      .insert(kennels)
      .values({ ownerAccountId: ctx.second.actor.accountId, status: 'NEEDS_CORRECTION', nameFa: 'کنل آزمایشی', reasonFa: 'نشانی کامل نیست.' })
      .returning();

    const mine = await myCases(db, owner);
    assert.equal(mine.length, before.length + 1);
    const sheet = mine.find((row) => row.href === '/registration/' + batch!.id)!;
    assert.equal(sheet.owner, 'USER');
    assert.equal(sheet.amountToman, 250000n);
    assert.ok(!mine.some((row) => row.href === '/kennels/' + kennel!.id));

    const theirs = (await myCases(db, ctx.second.actor)).find((row) => row.href === '/kennels/' + kennel!.id)!;
    assert.equal(theirs.owner, 'USER');
    assert.equal(theirs.noteFa, 'نشانی کامل نیست.');

    // The payment list carries the id support asks for, even when the payment failed.
    const line = (await myPayments(db, owner, { page: 1, pageSize: 20 })).items.find((row) => row.batchId === batch!.id)!;
    assert.equal(line.reference, 'HZP-CASE-TEST');
    assert.equal(line.originRoute, '/registration/x');
  });
});
