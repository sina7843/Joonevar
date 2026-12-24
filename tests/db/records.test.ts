/** «جستجو در پرونده‌ها» (SHL-002) and the sidebar's own spaces (SHL-019): only ever the account's own rows. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestAccount, createTestDb } from '../helpers/db.ts';
import { actorFor } from '../helpers/mating.ts';
import { animals } from '../../src/db/schema/animals.ts';
import { communities } from '../../src/db/schema/communities.ts';
import { searchOwnRecords } from '../../src/search/records.ts';
import { ownedSpaces } from '../../src/ui/owned-spaces.ts';

test('record search answers from the account’s own animals and never from another’s', async () => {
  const testDb = await createTestDb();
  try {
    const mine = await createTestAccount(testDb.db, '09990000201');
    const other = await createTestAccount(testDb.db, '09990000202');
    await testDb.db.insert(animals).values([
      { ownerAccountId: mine, name: 'ريكس آزمایشی', petId: 'PET-AAAA1111' },
      { ownerAccountId: other, name: 'رکس همسایه', petId: 'PET-BBBB2222' },
    ]);
    const me = actorFor(mine);
    const names = async (q: string) => (await searchOwnRecords(testDb.db, me, q)).animals.map((row) => row.name);

    // Persian and Arabic letters meet; codes match in part and in any case.
    assert.deepEqual(await names('ریکس'), ['ريكس آزمایشی']);
    assert.deepEqual(await names('pet-aaaa'), ['ريكس آزمایشی']);
    // Somebody else's record is not found, by name or by its exact code.
    assert.deepEqual(await names('همسایه'), []);
    assert.deepEqual(await names('PET-BBBB2222'), []);
    // A wildcard is a character, and an empty search lists nothing.
    assert.deepEqual(await names('%'), []);
    assert.deepEqual(await names('  '), []);

    assert.deepEqual(await ownedSpaces(testDb.db, me), { centre: false, club: false, shop: false });
    await testDb.db.insert(communities).values({ kind: 'CLUB', displayNameFa: 'کلاب آزمایشی', publicSlug: 'test-club-records', ownerAccountId: mine });
    assert.deepEqual(await ownedSpaces(testDb.db, me), { centre: false, club: true, shop: false });
    assert.deepEqual(await ownedSpaces(testDb.db, actorFor(other)), { centre: false, club: false, shop: false });
  } finally {
    await testDb.drop();
  }
});
