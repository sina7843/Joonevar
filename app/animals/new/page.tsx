import { redirect } from 'next/navigation';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { LockedServiceCard } from '../../../src/ui/card.tsx';
import { PageHeader } from '../../../src/ui/section-header.tsx';
import { db } from '../../../src/db/client.ts';
import { eligibilityFor } from '../../../src/domain/eligibility/service.ts';
import { breedOptions, openDraft } from '../../../src/animals/service.ts';
import { formatTomanFa } from '../../../src/domain/money.ts';
import { readMoney } from '../../../src/settings/service.ts';
import { AnimalWizard } from '../[id]/edit/wizard.tsx';

export const dynamic = 'force-dynamic';

/**
 * Animal registration (P07 / K10): step 1 of the form itself.
 *
 * An open draft continues at its saved step. Without one the empty first step
 * is shown and its save creates the draft, so opening the page writes nothing.
 *
 * The rule is enforced here on the server, not only on the card that links to
 * it: approved KYC opens this route and membership is not required (§9.1).
 */
export default async function NewAnimalPage() {
  const guard = await guardRoute('/animals/new');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const { actor } = guard;

  const eligibility = await eligibilityFor(db(), actor.accountId, 'ANIMAL_REGISTRATION');
  const draft = eligibility.allowed ? await openDraft(db(), actor) : null;
  if (draft) redirect('/animals/' + draft.id + '/edit?resumed=1');
  const breeds = eligibility.allowed ? await breedOptions(db()) : [];
  const sheetFeeFa = formatTomanFa(await readMoney(db(), 'fee.registration_sheet_toman'));

  return (
    <PublicShell
      actor={actor}
      title="ثبت حیوان تازه"
      pathname="/animals/new"
      header={
        <PageHeader
          crumbs={[
            { name: 'خانه', href: '/dashboard' },
            { name: 'حیوان‌های من', href: '/animals' },
            { name: 'ثبت حیوان تازه' },
          ]}
          title="ثبت حیوان تازه"
          back={{ href: '/animals' }}
          meta={['هر مرحله جدا ذخیره می‌شود؛ هر وقت برگردید از همان مرحله ادامه می‌دهید.']}
        />
      }
    >
      {eligibility.allowed ? (
        <AnimalWizard
          parentOf={null}
          sheetFeeFa={sheetFeeFa}
          breeds={breeds.map((breed) => ({ id: breed.id, nameFa: breed.nameFa, nameEn: breed.nameEn }))}
        />
      ) : (
        <LockedServiceCard serviceLabel="ثبت حیوان هم‌زیست" lock={eligibility.lock} />
      )}
    </PublicShell>
  );
}
