import type { ReactNode } from 'react';

/**
 * DS *Accordion* (`.hz-accordion`, native `<details>` / `<summary>`, so it
 * opens with the keyboard and without script). `boxed` is the bordered card
 * form used for FAQs and product details.
 */
export function Accordion({
  items,
  boxed = true,
  testId,
}: {
  items: ReadonlyArray<{ id?: string; title: ReactNode; body: ReactNode; open?: boolean }>;
  boxed?: boolean;
  testId?: string;
}) {
  return (
    <div className={boxed ? 'hz-accordion hz-accordion--boxed' : 'hz-accordion'} data-testid={testId}>
      {items.map((item, index) => (
        <details key={item.id ?? index} className="hz-accordion__item" open={item.open}>
          <summary className="hz-accordion__trigger">
            <span className="hz-accordion__title">{item.title}</span>
          </summary>
          <div className="hz-accordion__panel">{item.body}</div>
        </details>
      ))}
    </div>
  );
}
