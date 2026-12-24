/**
 * The three-generation ancestor list a pedigree prints (DS PedigreeTree).
 *
 * Parents come from the issued document, which froze them at issuance; the
 * older generations are read from those parents' own records. An ancestor that is
 * not in Hamzist is shown as «نامشخص» with the reason, never as a dash.
 */
import { and, eq, inArray } from 'drizzle-orm';
import type { DbClient } from '../db/client.ts';
import { animals, foreignPedigreeCases } from '../db/schema/animals.ts';
import { referenceBreeds } from '../db/schema/core.ts';
import { generationLabel } from '../domain/lineage.ts';
import type { PedigreeNode, PedigreeSheet } from './render.ts';

const SEX_FA: Record<string, string> = { MALE: 'نر', FEMALE: 'ماده' };

type AnimalRow = typeof animals.$inferSelect;

function node(roleFa: string, id: string | null | undefined, rows: ReadonlyMap<string, AnimalRow>, foreign: ReadonlySet<string>): PedigreeNode {
  const row = id ? rows.get(id) : undefined;
  if (!row) return { roleFa, nameFa: null, unknownFa: id ? 'پرونده در همزیست در دسترس نیست' : 'در همزیست ثبت نشده' };
  return { roleFa, nameFa: row.name ?? 'بدون نام', metaFa: generationLabel(row.generation), idFa: row.petId, foreign: foreign.has(row.id) };
}

export async function pedigreeSheetOf(
  database: DbClient,
  input: { animalId: string; sireAnimalId: string | null; damAnimalId: string | null },
): Promise<PedigreeSheet> {
  const [subject] = await database.select().from(animals).where(eq(animals.id, input.animalId));
  // One read per generation; `row(id)` is undefined for an ancestor that is not recorded.
  const byId = new Map<string, AnimalRow>();
  const row = (id: string | null | undefined) => (id ? byId.get(id) : undefined);
  const load = async (ids: readonly (string | null | undefined)[]) => {
    const wanted = [...new Set(ids.filter((id): id is string => !!id && !byId.has(id)))];
    if (wanted.length === 0) return;
    for (const found of await database.select().from(animals).where(inArray(animals.id, wanted))) byId.set(found.id, found);
  };
  const parentsOf = (ids: readonly (string | null | undefined)[]) => ids.flatMap((id) => [row(id)?.sireAnimalId, row(id)?.damAnimalId]);
  const first = [input.sireAnimalId, input.damAnimalId];
  await load(first);
  const second = parentsOf(first);
  await load(second);
  const third = parentsOf(second);
  await load(third);
  const foreignRows = byId.size
    ? await database
        .select({ animalId: foreignPedigreeCases.animalId })
        .from(foreignPedigreeCases)
        .where(and(inArray(foreignPedigreeCases.animalId, [...byId.keys()]), eq(foreignPedigreeCases.status, 'APPROVED')))
    : [];
  const foreign = new Set(foreignRows.map((entry) => entry.animalId));

  const [breed] = subject?.breedId
    ? await database.select().from(referenceBreeds).where(eq(referenceBreeds.id, subject.breedId))
    : [];
  const meta = [breed?.nameFa, subject?.sex ? SEX_FA[subject.sex] : null, subject ? generationLabel(subject.generation) : null]
    .filter((v): v is string => !!v)
    .join(' · ');

  return {
    subject: { nameFa: subject?.name ?? 'بدون نام', metaFa: meta },
    parents: [node('پدر', first[0], byId, foreign), node('مادر', first[1], byId, foreign)],
    grandparents: [
      node('پدرِ پدر', second[0], byId, foreign),
      node('مادرِ پدر', second[1], byId, foreign),
      node('پدرِ مادر', second[2], byId, foreign),
      node('مادرِ مادر', second[3], byId, foreign),
    ],
    greatGrandparents: third.map((id, index) => node(index % 2 === 0 ? 'پدر' : 'مادر', id, byId, foreign)),
  };
}
