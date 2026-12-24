'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '../db/client.ts';
import { guardRoute } from '../authz/guard.ts';
import { AppError, staleOf } from '../domain/errors.ts';
import { mergeRecord } from './merge.ts';

export interface MergeFormState {
  readonly ok?: boolean;
  readonly message?: string;
}

const field = (form: FormData, name: string): string => String(form.get(name) ?? '').trim();

/**
 * Mark one directory record a duplicate of another — §21 (PROMPT-016).
 *
 * The service decides everything; this only carries the form to it and says
 * what happened. A merge changes what the public lists show, so the public
 * sections are revalidated too.
 */
export async function mergeRecordAction(_previous: MergeFormState, form: FormData): Promise<MergeFormState> {
  let done: string | null = null;
  const kind = field(form, 'kind');
  try {
    const guard = await guardRoute('/admin/merge');
    if (!guard.ok) throw guard.denied;

    // The duplicate arrives as `id:version`, so the choice and the version it
    // was made against can never drift apart.
    const [duplicateId, version] = field(form, 'duplicate').split(':');
    const row = await mergeRecord(db(), guard.actor, {
      kind: field(form, 'kind'),
      duplicateId: duplicateId ?? '',
      primaryId: field(form, 'primaryId'),
      expectedVersion: Number(version ?? ''),
      reason: field(form, 'reason'),
      choices: Object.fromEntries([...form.entries()].flatMap(([key, value]) => (key.startsWith('choice:') ? [[key.slice(7), String(value)]] : []))),
      expectedPrimaryVersion: Number(field(form, 'primaryVersion')),
    });
    done = row.id;

    revalidatePath('/admin/merge', 'layout');
    for (const path of ['/veterinarians', '/centers', '/associations']) revalidatePath(path, 'layout');
  } catch (error) {
    if (error instanceof AppError) return { ok: false, message: error.message, ...staleOf(error) };
    throw error;
  }
  // The compared pair no longer exists; the page says what was done and links the primary.
  redirect('/admin/merge?kind=' + kind + '&done=' + done);
}
