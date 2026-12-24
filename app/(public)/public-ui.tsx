import Link from 'next/link';
import type { ReactNode } from 'react';
import { ButtonLink } from '../../src/ui/button.tsx';
import { Icon } from '../../src/ui/icon.tsx';

/*
 * Small compositions shared by the public SiteShell pages (P01–P03), built only
 * from DS classes. Filters are plain GET controls so the URL holds the state and
 * the lists work without script (P02).
 */

/** One filter select (`.hz-filter-group` row): label, `.hz-select`, «همه …» first. */
export function FilterSelect({
  name,
  label,
  value,
  all,
  options,
  testId,
  id,
  form,
}: {
  name: string;
  label: string;
  value: string | null;
  all: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  testId?: string;
  id: string;
  /** Owner form when the select sits outside it (filter column beside the results). */
  form?: string;
}) {
  return (
    <div className="hz-field">
      <label htmlFor={id} className="hz-field__label">
        {label}
      </label>
      <span className="hz-select-wrap">
        <select id={id} name={name} form={form} defaultValue={value ?? ''} className="hz-select" data-testid={testId}>
          <option value="">{all}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}

/**
 * One group of filter checkboxes (`fieldset.hz-filter-group`, P02): each value
 * with how many results it would leave. Checked values are always listed, even
 * at zero, so a filter can be taken off where it was put on.
 */
export function FilterChecks({
  name,
  legend,
  values,
  options,
  form,
  testId,
}: {
  name: string;
  legend: string;
  values: readonly string[];
  options: ReadonlyArray<{ value: string; label: string; count: number }>;
  form?: string;
  /** Each box gets `testId-value`. */
  testId?: string;
}) {
  if (options.length === 0) return null;
  return (
    <fieldset className="hz-filter-group">
      <legend className="hz-filter-group__title">{legend}</legend>
      <div className="max-h-[264px] overflow-y-auto">
        {options.map((option) => (
          <label key={option.value} className="hz-check">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              form={form}
              defaultChecked={values.includes(option.value)}
              data-testid={testId ? testId + '-' + option.value : undefined}
            />
            <span className="hz-check__text">{option.label}</span>
            <span className="hz-chip__count">{option.count.toLocaleString('fa-IR')}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One filter text/number input with its label. */
export function FilterInput({
  name,
  label,
  value,
  testId,
  id,
  form,
  ltr = false,
  inputMode,
}: {
  name: string;
  label: string;
  value: string;
  testId?: string;
  id: string;
  form?: string;
  ltr?: boolean;
  inputMode?: 'numeric' | 'text';
}) {
  return (
    <div className="hz-field">
      <label htmlFor={id} className="hz-field__label">
        {label}
      </label>
      <input
        id={id}
        name={name}
        form={form}
        defaultValue={value}
        inputMode={inputMode}
        dir={ltr ? 'ltr' : undefined}
        className={ltr ? 'hz-input hz-input--ltr' : 'hz-input'}
        data-testid={testId}
      />
    </div>
  );
}

export { FilterPanel } from './filter-panel.tsx';

export { CtaBand } from '../../src/ui/cta-band.tsx';

/** A filtered list with no result names the filters that are on, so the visitor knows what to take off (P02 States). */
export function activeFiltersFa(names: ReadonlyArray<string | null | undefined | false>): string {
  const on = names.filter((name): name is string => typeof name === 'string' && name !== '');
  return on.length === 0 ? 'جست‌وجو را ساده‌تر کنید.' : 'فیلترهای فعال: ' + on.map((name) => '«' + name + '»').join('، ') + '. یکی را بردارید یا همه را پاک کنید.';
}
