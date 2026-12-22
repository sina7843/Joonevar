import { cache } from 'react';
import { and, inArray, isNotNull } from 'drizzle-orm';
import { db } from '../db/client.ts';
import { storedFiles } from '../db/schema/core.ts';
import type { ImageFocus } from './focus.ts';

async function load(ids: readonly string[]): Promise<Map<string, ImageFocus>> {
  const rows = await db()
    .select({ id: storedFiles.id, x: storedFiles.focusX, y: storedFiles.focusY })
    .from(storedFiles)
    .where(and(inArray(storedFiles.id, [...ids]), isNotNull(storedFiles.focusX)));
  return new Map(rows.map((row) => [row.id, { x: row.x!, y: row.y! }]));
}

/** One reader per request: the pictures rendered together are asked for in one query. */
const reader = cache(() => {
  let open: { ids: Set<string>; found: Promise<Map<string, ImageFocus>> } | null = null;
  return (id: string): Promise<ImageFocus | null> => {
    if (open === null) {
      const ids = new Set<string>();
      open = {
        ids,
        found: Promise.resolve().then(() => {
          open = null;
          return load([...ids]);
        }),
      };
    }
    open.ids.add(id);
    return open.found.then((found) => found.get(id) ?? null);
  };
});

/** The focal point stored with a picture, or null for the default crop. */
export const focusOf = (fileId: string | null): Promise<ImageFocus | null> => (fileId === null ? Promise.resolve(null) : reader()(fileId));
