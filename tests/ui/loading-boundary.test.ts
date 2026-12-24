/**
 * A page that saves in place carries no loading.tsx beside it (DEC-0282).
 *
 * With the boundary there, a server action that revalidates its own page is
 * saved but its transition never commits: the button stays disabled and the
 * result never shows until a manual reload.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SUBMITS = /useActionState|useTransition|useFormStatus|^'use server'/m;
/* Every page renders the shell; its own action, signing out, leaves the page. */
const SHELL = path.normalize('src/ui/shell.tsx');

function submitter(file: string, seen = new Set<string>()): string | null {
  if (seen.has(file) || file === SHELL) return null;
  seen.add(file);
  const source = fs.readFileSync(file, 'utf8');
  if (SUBMITS.test(source)) return file;
  for (const [, spec] of source.matchAll(/^(?:import|export) (?!type )[^;]*? from '(\.[^']+\.tsx)'/gm)) {
    const next = path.normalize(path.join(path.dirname(file), spec!));
    const found = fs.existsSync(next) ? submitter(next, seen) : null;
    if (found) return found;
  }
  return null;
}

test('no page with an in-place save sits behind a loading boundary', () => {
  const offenders = fs
    .globSync('app/**/loading.tsx')
    .map((file) => path.join(path.dirname(file), 'page.tsx'))
    .filter((page) => fs.existsSync(page))
    .map((page) => [page, submitter(page)] as const)
    .filter(([, found]) => found !== null)
    .map(([page, found]) => page + ' → ' + found);
  assert.deepEqual(offenders, []);
});
