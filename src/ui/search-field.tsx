'use client';

import { useRef, useState, type InputHTMLAttributes } from 'react';
import { Icon } from './icon.tsx';

/**
 * DS *SearchField* (`.hz-search`): the magnifier at the start, a 48px input
 * with `dir="auto"` (a Latin code reads left to right), a visually hidden label
 * and, while there is text, a «پاک کردن جستجو» button at the end (CMPB-013). It
 * renders the field only; the page owns the `<form method="get">` so the search
 * stays an address (P02). Suggestions are not drawn: the lists search on submit.
 */
export function SearchField({
  id,
  label,
  size = 'md',
  className = '',
  defaultValue,
  ...rest
}: { id: string; label: string; size?: 'md' | 'lg' } & Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'>) {
  const input = useRef<HTMLInputElement>(null);
  const [filled, setFilled] = useState(defaultValue !== undefined && String(defaultValue) !== '');
  return (
    <div
      className={['hz-input-wrap hz-input-wrap--icon hz-search', filled ? 'hz-input-wrap--action' : '', size === 'lg' ? 'hz-search--lg' : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      <label htmlFor={id} className="hz-visually-hidden">
        {label}
      </label>
      <span className="hz-input-wrap__icon" aria-hidden="true">
        <Icon name="magnifyingGlass" size="sm" />
      </span>
      <input
        ref={input}
        id={id}
        type="search"
        dir="auto"
        className="hz-input"
        placeholder={label}
        aria-label={label}
        defaultValue={defaultValue}
        onInput={(event) => setFilled(event.currentTarget.value !== '')}
        {...rest}
      />
      {filled ? (
        <span className="hz-input-wrap__action">
          <button
            type="button"
            className="hz-icon-btn"
            aria-label="پاک کردن جستجو"
            onClick={() => {
              if (input.current) {
                input.current.value = '';
                input.current.focus();
              }
              setFilled(false);
            }}
          >
            <Icon name="x" size="sm" />
          </button>
        </span>
      ) : null}
    </div>
  );
}
