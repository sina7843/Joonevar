'use client';

import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Field } from './field.tsx';
import { Icon } from './icon.tsx';

export interface BreedOption {
  readonly id: string;
  readonly nameFa: string;
  readonly nameEn: string;
}

/** Arabic ي/ك/ة and Persian ی/ک/ه match each other; ZWNJ and spaces are ignored (CMPA1-050). */
const foldChar = (char: string) =>
  char
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[\u200c\s]/g, '');
const fold = (value: string) => [...value].map(foldChar).join('');

/** The matched part in <mark>, found on the folded text and cut from the real one. */
function marked(text: string, needle: string): ReactNode {
  if (needle === '') return text;
  const chars = [...text];
  // One entry per folded character: the index of the character it came from.
  const from = chars.flatMap((char, index) => [...foldChar(char)].map(() => index));
  const at = fold(text).indexOf(needle);
  if (at < 0) return text;
  const start = from[at]!;
  const end = from[at + needle.length - 1]! + 1;
  return (
    <>
      {chars.slice(0, start).join('')}
      <mark>{chars.slice(start, end).join('')}</mark>
      {chars.slice(end).join('')}
    </>
  );
}

/**
 * Choosing a breed — DS *Combobox*, prototype F04.
 *
 * Both names are searched, including "retriever" in latin script. The value
 * lives in the input and is submitted through a hidden one, so the form posts
 * exactly what a select would. ↓/↑ move, Enter picks, Escape closes and then
 * clears.
 *
 * Nothing is invented here: the breed list is the reference data from the
 * database, and an unmatched search offers no free-text value — a breed the
 * association has not published is not a breed this form can create.
 */
export function BreedPicker({
  breeds,
  defaultValue,
  name = 'breedId',
  required,
  testId,
}: {
  breeds: readonly BreedOption[];
  defaultValue?: string | null;
  name?: string;
  required?: boolean;
  testId?: string;
}) {
  const [selected, setSelected] = useState<string | null>(defaultValue ?? null);
  /** What is being typed; `null` while the input shows the chosen breed. */
  const [term, setTerm] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);

  const chosen = breeds.find((breed) => breed.id === selected) ?? null;
  const needle = fold(term ?? '');
  const matches = useMemo(
    () => (needle === '' ? breeds : breeds.filter((breed) => fold(breed.nameFa).includes(needle) || fold(breed.nameEn).includes(needle))),
    [breeds, needle],
  );

  const show = () => {
    if (open) return;
    setOpen(true);
    setActive(matches.findIndex((breed) => breed.id === selected));
  };
  const close = () => {
    setOpen(false);
    setActive(-1);
    setTerm(null);
  };
  const pick = (breed: BreedOption) => {
    setSelected(breed.id);
    close();
  };
  const move = (to: number) => {
    setActive(to);
    list.current?.children[to]?.scrollIntoView({ block: 'nearest' });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return show();
      if (matches.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      move(active < 0 ? (step > 0 ? 0 : matches.length - 1) : (active + step + matches.length) % matches.length);
    } else if (event.key === 'Enter' && open) {
      // Enter in an open list picks; it never submits the step half-chosen.
      event.preventDefault();
      if (matches[active]) pick(matches[active]);
    } else if (event.key === 'Escape') {
      if (open) close();
      else setSelected(null);
    }
  };

  return (
    <div>
      <input type="hidden" name={name} value={selected ?? ''} data-testid={testId} />
      <Field label="نژاد" required={required} hint="با نام فارسی یا انگلیسی جست‌وجو کنید؛ مثلاً «رتریور» یا «retriever».">
        {({ inputId, describedBy }) => (
          <div
            className="hz-combobox"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) close();
            }}
          >
            <div className="hz-combobox__control">
              <input
                id={inputId}
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={open && matches[active] ? listId + '-' + active : undefined}
                aria-describedby={describedBy}
                aria-required={required || undefined}
                autoComplete="off"
                dir="auto"
                placeholder="جست‌وجوی نژاد"
                className="hz-combobox__input"
                value={term ?? chosen?.nameFa ?? ''}
                onFocus={(event) => event.currentTarget.select()}
                onClick={show}
                onChange={(event) => {
                  setTerm(event.target.value);
                  setOpen(true);
                  setActive(event.target.value.trim() === '' ? -1 : 0);
                }}
                onKeyDown={onKeyDown}
                data-testid={testId ? testId + '-search' : undefined}
              />
              <span className="hz-combobox__end" aria-hidden="true">
                <Icon name="caretDown" size="sm" />
              </span>
            </div>

            {/* Pressing on the list must not blur the input before the click lands. */}
            <div className="hz-listbox hz-listbox--popover" hidden={!open} onMouseDown={(event) => event.preventDefault()}>
              <ul ref={list} id={listId} role="listbox" aria-label="نژادها" className="hz-listbox__list" data-testid={testId ? testId + '-list' : undefined}>
                {matches.map((breed, index) => (
                  <li
                    key={breed.id}
                    id={listId + '-' + index}
                    role="option"
                    aria-selected={index === active || (active < 0 && breed.id === selected)}
                    className="hz-listbox__option"
                    onClick={() => pick(breed)}
                    data-testid={'breed-option-' + breed.id}
                  >
                    <span className="hz-listbox__text">
                      <span className="hz-listbox__primary">{marked(breed.nameFa, needle)}</span>
                      <span className="hz-listbox__meta">
                        <bdi dir="ltr">{marked(breed.nameEn, needle)}</bdi>
                      </span>
                    </span>
                    {breed.id === selected ? <Icon name="check" size="sm" /> : null}
                  </li>
                ))}
              </ul>
              {matches.length === 0 ? (
                <p className="hz-listbox__empty" data-testid={testId ? testId + '-empty' : undefined}>
                  نژادی با این عبارت پیدا نشد. فهرست نژادها را انجمن نگه می‌دارد؛ نام دلخواه اضافه نمی‌شود.
                </p>
              ) : null}
            </div>
            <span role="status" className="hz-visually-hidden">
              {open && needle !== '' ? matches.length.toLocaleString('fa-IR') + ' نژاد پیدا شد' : ''}
            </span>
          </div>
        )}
      </Field>
    </div>
  );
}
