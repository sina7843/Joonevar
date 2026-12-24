import { useId, type ReactElement, type ReactNode } from 'react';
import { cloneElement } from 'react';

/**
 * DS *Tooltip* (`.hz-tooltip-anchor` + `.hz-tooltip`): a short label shown on
 * hover (after 400 ms) and on keyboard focus, never the only place a fact
 * lives. For an icon button it repeats the button's `aria-label`, so it is
 * `aria-hidden`; with `describes` it adds a description instead (CMPB-077).
 */
export function Tooltip({ text, describes = false, below = false, children }: { text: ReactNode; describes?: boolean; below?: boolean; children: ReactElement<{ 'aria-describedby'?: string }> }) {
  const id = useId();
  return (
    <span className="hz-tooltip-anchor">
      {describes ? cloneElement(children, { 'aria-describedby': id }) : children}
      <span className={below ? 'hz-tooltip hz-tooltip--below' : 'hz-tooltip'} role={describes ? 'tooltip' : undefined} id={describes ? id : undefined} aria-hidden={describes ? undefined : true}>
        {text}
      </span>
    </span>
  );
}
