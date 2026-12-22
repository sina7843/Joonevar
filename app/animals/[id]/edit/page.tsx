import { guardRoute } from '../../../../src/authz/guard.ts';
import { AccessDenied, RecordNotFound } from '../../../../src/ui/access-denied.tsx';
import { AppError } from '../../../../src/domain/errors.ts';
import { PublicShell } from '../../../../src/ui/shell.tsx';
import { db } from '../../../../src/db/client.ts';
import { breedOptions, draftOf, requireOwnedAnimal } from '../../../../src/animals/service.ts';
import { formatTomanFa } from '../../../../src/domain/money.ts';
import { readMoney } from '../../../../src/settings/service.ts';
import { focusOf } from '../../../../src/media/focus-reader.ts';
import { AnimalWizard } from './wizard.tsx';
import { PageHeader } from '../../../../src/ui/section-header.tsx';
import { StatusBadge } from '../../../../src/ui/status.tsx';

export const dynamic = 'force-dynamic';

/**
 * The six-step registration form (§9.1, PET-004…PET-008).
 *
 * The draft is a real row, so leaving and returning — including a detour to
 * register a missing parent — restores every entered value.
 */
export default async function EditAnimalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ parentOf?: string; resumed?: string }>;
}) {
  const { id } = await params;
  const guard = await guardRoute('/animals/' + id + '/edit');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  let animal;
  try {
    animal = await requireOwnedAnimal(db(), guard.actor, id);
  } catch (error) {
    // Ownership is a record-level rule, not a route rule, so it answers here.
    if (error instanceof AppError && error.code === 'NOT_FOUND') return <RecordNotFound error={error} />;
    throw error;
  }
  const breeds = await breedOptions(db());
  const sheetFeeFa = formatTomanFa(await readMoney(db(), 'fee.registration_sheet_toman'));
  const draft = draftOf(animal);
  const { parentOf, resumed } = await searchParams;
  const isDraft = animal.status === 'DRAFT';
  const savedDate = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' }).format(animal.updatedAt);
  const savedTime = new Intl.DateTimeFormat('fa-IR', { timeStyle: 'short', timeZone: 'Asia/Tehran' }).format(animal.updatedAt);

  return (
    <PublicShell
      actor={guard.actor}
      title="ثبت حیوان تازه"
      pathname={'/animals/' + id + '/edit'}
      header={
        <div>
          <PageHeader
            crumbs={[
              { name: 'خانه', href: '/dashboard' },
              { name: 'حیوان‌های من', href: '/animals' },
              { name: 'ثبت حیوان تازه' },
            ]}
            title={'ثبت حیوان تازه · ' + (animal.name ?? 'بدون نام')}
            back={{ href: '/animals' }}
            aside={<StatusBadge status={animal.status} />}
            meta={[
              ...(isDraft
                ? [
                    'ادامه از مرحله ' + Math.min(Math.max(animal.draftStep, 1), 6).toLocaleString('fa-IR') + ' از ۶',
                    'پیش‌نویس ذخیره شد، ' + savedDate + '، ' + savedTime,
                  ]
                : []),
              'هر مرحله جدا ذخیره می‌شود؛ هر وقت برگردید از همان مرحله ادامه می‌دهید.',
            ]}
          />
        </div>
      }
    >
      <AnimalWizard
        parentOf={parentOf ?? null}
        sheetFeeFa={sheetFeeFa}
        resumed={isDraft && resumed === '1'}
        breeds={breeds.map((breed) => ({
          id: breed.id,
          nameFa: breed.nameFa,
          nameEn: breed.nameEn,
        }))}
        animal={{
          id: animal.id,
          name: animal.name,
          breedId: animal.breedId,
          sex: animal.sex,
          birthDate: animal.birthDate,
          birthDateApproximate: animal.birthDateApproximate,
          color: animal.color,
          markings: animal.markings,
          photoFileId: animal.photoFileId,
          photoFocus: await focusOf(animal.photoFileId),
          declaredMicrochipNumber: animal.declaredMicrochipNumber,
          origin: animal.origin,
          generation: animal.generation,
          draftStep: animal.draftStep,
          ownPedigreeCode: draft.ownPedigreeCode ?? null,
          sirePedigreeCode: draft.sirePedigreeCode ?? null,
          damPedigreeCode: draft.damPedigreeCode ?? null,
          lastLineageState: draft.lastLineageState ?? null,
        }}
      />
    </PublicShell>
  );
}
