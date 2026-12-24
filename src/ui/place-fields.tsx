'use client';

import { useId, useState } from 'react';
import { SelectField, TextField } from './field.tsx';

/** Province and city names from the geography reference (`directoryReferenceData`). */
export interface PlaceNames {
  readonly provinces: readonly { readonly code: string; readonly nameFa: string }[];
  readonly cities: readonly { readonly provinceCode: string; readonly nameFa: string }[];
}

/**
 * Province and city of an address kept as names — DS *LocationField*.
 *
 * The province is a choice from the reference list. The city stays writable and
 * suggests the known cities of that province: the reference holds the centres
 * of the provinces only, so a closed list would refuse most real addresses. A
 * saved province that is not in the list stays selectable as it was written.
 */
export function PlaceFields({
  places,
  province: savedProvince,
  city,
  cityRequired,
  testIdPrefix,
}: {
  places: PlaceNames;
  province: string | null;
  city: string | null;
  cityRequired?: boolean;
  testIdPrefix: string;
}) {
  const [province, setProvince] = useState(savedProvince ?? '');
  const listId = useId();
  const code = places.provinces.find((row) => row.nameFa === province)?.code;
  const names = places.provinces.map((row) => row.nameFa);
  if (savedProvince && !names.includes(savedProvince)) names.unshift(savedProvince);
  return (
    <div className="grid gap-lg md:grid-cols-2">
      <SelectField
        label="استان"
        name="province"
        value={province}
        onChange={(event) => setProvince(event.target.value)}
        options={names.map((name) => ({ value: name, label: name }))}
        data-testid={testIdPrefix + 'province'}
      />
      <TextField label="شهر" name="city" required={cityRequired} defaultValue={city ?? ''} list={listId} autoComplete="off" data-testid={testIdPrefix + 'city'} />
      <datalist id={listId}>
        {places.cities
          .filter((row) => code === undefined || row.provinceCode === code)
          .map((row) => (
            <option key={row.provinceCode + row.nameFa} value={row.nameFa} />
          ))}
      </datalist>
    </div>
  );
}
