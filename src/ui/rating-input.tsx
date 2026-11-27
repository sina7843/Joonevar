'use client';

import { useState } from 'react';
import { Icon } from './icon.tsx';

const fa = (n: number) => n.toLocaleString('fa-IR');

/**
 * DS *Rating* (input): five star radios in 44px targets inside a fieldset, the
 * chosen value read back as «۴ از ۵» (CMPB-023). The stars light up by CSS
 * (`:has(input:checked)`); state only drives the live text.
 */
export function RatingInput({ legend, name, required = false, testId }: { legend: string; name: string; required?: boolean; testId?: string }) {
  const [value, setValue] = useState(0);
  return (
    <fieldset className="hz-rating-input">
      <legend className="hz-field__label">
        {legend}
        {required ? (
          <span className="hz-field__req" aria-hidden="true">
            {' *'}
          </span>
        ) : null}
      </legend>
      <div className="hz-rating-input__row">
        <span className="hz-rating-input__stars">
          {[1, 2, 3, 4, 5].map((score) => (
            <label key={score} className="hz-rating-input__opt">
              <input
                type="radio"
                name={name}
                value={score}
                required={required}
                aria-label={fa(score) + ' از ۵'}
                onChange={() => setValue(score)}
                data-testid={testId ? testId + '-' + score : undefined}
              />
              <span className="hz-rating-input__off">
                <Icon name="star" size="md" />
              </span>
              <span className="hz-rating-input__on">
                <Icon name="star" size="md" weight="fill" />
              </span>
            </label>
          ))}
        </span>
        <span className={value ? 'hz-rating-input__value' : 'hz-rating-input__value hz-rating-input__value--empty'} aria-live="polite">
          {value ? fa(value) + ' از ۵' : 'انتخاب نشده'}
        </span>
      </div>
    </fieldset>
  );
}
