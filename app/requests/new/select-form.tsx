'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '../../../src/ui/card.tsx';
import { ActionRow, Button } from '../../../src/ui/button.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { SERVICE_TYPE_FA, type VisitServiceTypeName } from '../../../src/domain/referral.ts';
import { encodeSelection } from '../selection.ts';
import { SectionHeader } from '../../../src/ui/section-header.tsx';

/**
 * Animal selection with an independent service per animal — §11.2.
 *
 * The group is only a way to show several animals together. Each animal keeps
 * its own service choice here and gets its own request and code later, so
 * nothing about this screen turns the group into a single booking.
 */
export function SelectAnimalsForm({
  context,
  services,
  animals,
}: {
  context: string;
  services: readonly VisitServiceTypeName[];
  animals: ReadonlyArray<{ id: string; name: string | null }>;
}) {
  const router = useRouter();
  const single = services.length === 1;
  const [chosen, setChosen] = useState<Record<string, VisitServiceTypeName>>({});
  const [error, setError] = useState<string | null>(null);

  const toggle = (animalId: string) => {
    setChosen((current) => {
      const next = { ...current };
      if (next[animalId]) delete next[animalId];
      else next[animalId] = services[0]!;
      return next;
    });
  };

  const items = Object.entries(chosen).map(([animalId, serviceType]) => ({ animalId, serviceType }));

  const submit = () => {
    if (items.length === 0) {
      setError('حداقل یک حیوان انتخاب کنید.');
      return;
    }
    router.push('/vets?context=' + context + '&sel=' + encodeURIComponent(encodeSelection(items)));
  };

  return (
    <Card>
      <SectionHeader title="انتخاب حیوان و نوع خدمت" size="sm" />
      {single ? null : (
        <p className="mt-md text-caption text-text-secondary">
          نوع خدمت هر حیوان جداگانه انتخاب می‌شود؛ انتخاب یک حیوان روی بقیه اثری ندارد.
        </p>
      )}
      {error ? (
        <div className="mt-md">
          <Alert tone="error" title={error} />
        </div>
      ) : null}

      <ul className="mt-lg space-y-md" data-testid="animal-picker">
        {animals.map((animal) => {
          const selected = chosen[animal.id];
          return (
            <li key={animal.id} className="rounded-lg border border-border-default px-lg py-xs">
              <label className="hz-check">
                <input
                  type="checkbox"
                  checked={selected !== undefined}
                  onChange={() => toggle(animal.id)}
                  data-testid={'pick-animal-' + animal.id}
                />
                <span className="hz-check__text">
                  <span className="hz-check__label">{animal.name ?? 'بدون نام'}</span>
                </span>
              </label>

              {selected === undefined ? null : (
                <fieldset className="hz-fieldset mb-sm ps-s32">
                  <legend className="hz-field__label">نوع خدمت این حیوان</legend>
                  {/* DS RadioCard (CMPB-020): the cost line says who sets it; the visit fee is the vet's, never «۰». */}
                  <div className="grid gap-sm md:grid-cols-2">
                    {services.map((service) => (
                      <label key={service} className="hz-option">
                        <input
                          type="radio"
                          name={'service-' + animal.id}
                          checked={selected === service}
                          onChange={() => setChosen((c) => ({ ...c, [animal.id]: service }))}
                          data-testid={'service-' + animal.id + '-' + service}
                        />
                        <span className="hz-option__text">
                          <span className="hz-option__label">{SERVICE_TYPE_FA[service]}</span>
                          <span className="hz-option__desc">نمونه‌گیری خون در این خدمت اجباری است. هزینه را دامپزشک یا مرکز اعلام می‌کند.</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </li>
          );
        })}
      </ul>

      <ActionRow
        sticky
        primary={
          <Button type="button" size="lg" onClick={submit} data-testid="choose-vet">
            انتخاب دامپزشک و مرکز
          </Button>
        }
      />
    </Card>
  );
}
