import Link from 'next/link';
import { Icon } from './icon.tsx';

/**
 * Stepper — DS *Stepper* (`.hz-stepper`, P07). Horizontal from 768px; below it
 * the compact form («مرحله ۲ از ۶» + name + bar + «بعدی: …»). Done steps link
 * back (a `href` on the server, `onSelect` inside a client form); upcoming
 * steps are never links.
 */
export interface StepperStep {
  readonly label: string;
  readonly href?: string;
  /** Saved value shown under a done step in the vertical form («ژرمن شپرد، نر»). */
  readonly summary?: string | null;
}

const fa = (n: number) => n.toLocaleString('fa-IR');

export function Stepper({
  steps,
  current,
  label,
  onSelect,
  orientation = 'horizontal',
}: {
  steps: readonly StepperStep[];
  /** 1-based. */
  current: number;
  label: string;
  onSelect?: (step: number) => void;
  /** `vertical` for a side column from 1024 (CMPB-100); the compact bar is the phone form either way. */
  orientation?: 'horizontal' | 'vertical';
}) {
  const total = steps.length;
  const now = steps[current - 1];
  const next = steps[current];
  return (
    <>
      <div className="hz-progress hz-hide-md">
        <div className="hz-progress__label">
          <span>{'مرحله ' + fa(current) + ' از ' + fa(total)}</span>
          <b>{now?.label}</b>
        </div>
        <div
          className="hz-progress__track"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={current}
          aria-valuetext={'مرحله ' + fa(current) + ' از ' + fa(total) + ': ' + (now?.label ?? '')}
          aria-label={label}
        >
          <div className="hz-progress__fill" style={{ width: (current / total) * 100 + '%' }} />
        </div>
        {next ? <span className="hz-progress__next">{'بعدی: ' + next.label}</span> : null}
      </div>
      <nav aria-label={label} className="hz-show-md">
        <ol className={orientation === 'vertical' ? 'hz-stepper hz-stepper--vertical' : 'hz-stepper'}>
          {steps.map((step, index) => {
            const n = index + 1;
            const done = n < current;
            const isCurrent = n === current;
            return (
              <li
                key={step.label}
                className={['hz-step', done ? 'hz-step--done' : '', isCurrent ? 'hz-step--current' : ''].join(' ').trim()}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span className="hz-step__dot">{done ? <Icon name="check" size="xs" /> : fa(n)}</span>
                <span className={orientation === 'vertical' ? 'hz-step__label' : 'contents'}>
                  {done && step.href ? (
                    <Link className="hz-step__link" href={step.href}>
                      {step.label}
                      <span className="hz-visually-hidden"> (انجام‌شده)</span>
                    </Link>
                  ) : done && onSelect ? (
                    <button type="button" className="hz-step__link" onClick={() => onSelect(n)}>
                      {step.label}
                      <span className="hz-visually-hidden"> (انجام‌شده)</span>
                    </button>
                  ) : (
                    <span>{step.label}</span>
                  )}
                  {orientation === 'vertical' && done && step.summary ? <span className="hz-step__sub">{step.summary}</span> : null}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
