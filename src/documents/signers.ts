import { eq } from 'drizzle-orm';
import type { DbClient } from '../db/client.ts';
import { microchips } from '../db/schema/clinical.ts';
import { profiles } from '../db/schema/identity.ts';
import { vetProfiles } from '../db/schema/vets.ts';

/**
 * Names printed in a document's signature slots (DEC-0288). They are read once,
 * at issuance, and kept on the document: a later change of name does not rewrite
 * an issued document, and an older document keeps its «—».
 */
export async function personNameFa(database: DbClient, accountId: string): Promise<string | null> {
  const [row] = await database
    .select({ firstName: profiles.firstName, lastName: profiles.lastName })
    .from(profiles)
    .where(eq(profiles.accountId, accountId))
    .limit(1);
  return row ? (row.firstName + ' ' + row.lastName).trim() || null : null;
}

/** The vet who confirmed the animal and bound its microchip, by the name of their professional profile. */
export async function chipVetNameFa(database: DbClient, animalId: string): Promise<string | null> {
  const [chip] = await database
    .select({ accountId: microchips.boundByAccountId, vetNameFa: vetProfiles.displayNameFa })
    .from(microchips)
    .leftJoin(vetProfiles, eq(vetProfiles.accountId, microchips.boundByAccountId))
    .where(eq(microchips.animalId, animalId))
    .limit(1);
  return chip ? (chip.vetNameFa ?? personNameFa(database, chip.accountId)) : null;
}
