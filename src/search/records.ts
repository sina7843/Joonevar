import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import type { DbClient } from '../db/client.ts';
import { animals } from '../db/schema/animals.ts';
import { referenceBreeds } from '../db/schema/core.ts';
import { referralCodes, vetVisitRequests } from '../db/schema/vets.ts';
import { toLatinDigits } from '../domain/identity.ts';
import { unifyPersianLetters } from '../breeds/model.ts';
import type { Actor } from '../authz/actor.ts';

/**
 * «جستجو در پرونده‌ها» (SHL-002): the signed-in account's own animals by name,
 * PET- or pedigree code, and its own visit requests by HZ- code or animal
 * name. Ownership is part of both queries, so nothing here can reveal that
 * somebody else's record exists.
 */
export interface RecordHits {
  readonly animals: ReadonlyArray<{ id: string; name: string | null; petId: string | null; breedFa: string | null }>;
  readonly requests: ReadonlyArray<{ id: string; code: string | null; serviceType: typeof vetVisitRequests.$inferSelect.serviceType; status: typeof vetVisitRequests.$inferSelect.status; animalName: string | null }>;
}

const LIMIT = 20;

export async function searchOwnRecords(database: DbClient, actor: Actor, raw: string): Promise<RecordHits> {
  const term = unifyPersianLetters(toLatinDigits(raw).trim()).replace(/\s+/g, ' ').slice(0, 80);
  if (term === '') return { animals: [], requests: [] };
  const pattern = '%' + term.replace(/[\\%_]/g, (character) => '\\' + character) + '%';
  const nameMatches = sql`translate(${animals.name}, 'يك', 'یک') ilike ${pattern}`;

  const [animalRows, requestRows] = await Promise.all([
    database
      .select({ id: animals.id, name: animals.name, petId: animals.petId, breedFa: referenceBreeds.nameFa })
      .from(animals)
      .leftJoin(referenceBreeds, eq(referenceBreeds.id, animals.breedId))
      .where(and(eq(animals.ownerAccountId, actor.accountId), or(nameMatches, ilike(animals.petId, pattern), ilike(animals.pedigreeCode, pattern))))
      .orderBy(desc(animals.updatedAt))
      .limit(LIMIT),
    database
      .select({ id: vetVisitRequests.id, serviceType: vetVisitRequests.serviceType, status: vetVisitRequests.status, animalName: animals.name })
      .from(vetVisitRequests)
      .innerJoin(animals, eq(animals.id, vetVisitRequests.animalId))
      .where(
        and(
          eq(vetVisitRequests.ownerAccountId, actor.accountId),
          or(nameMatches, sql`exists (select 1 from ${referralCodes} where ${referralCodes.requestId} = ${vetVisitRequests.id} and ${referralCodes.code} ilike ${pattern})`),
        ),
      )
      .orderBy(desc(vetVisitRequests.createdAt))
      .limit(LIMIT),
  ]);
  const codes = requestRows.length
    ? await database
        .select({ requestId: referralCodes.requestId, code: referralCodes.code })
        .from(referralCodes)
        .where(inArray(referralCodes.requestId, requestRows.map((row) => row.id)))
        .orderBy(desc(referralCodes.issuedAt))
    : [];
  return { animals: animalRows, requests: requestRows.map((row) => ({ ...row, code: codes.find((c) => c.requestId === row.id)?.code ?? null })) };
}
