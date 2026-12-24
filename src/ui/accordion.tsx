import type { ReactNode } from 'react';
import { Icon } from './icon.tsx';

/**
 * DS *Accordion* (`.hz-accordion`, native `<details>` / `<summary>`, so it
 * opens with the keyboard and without script). `boxed` is the bordered card
 * form used for FAQs and product details; `sm` is the dense size for forms
 * folded inside a card.
 */
export function Accordion({
  items,
  boxed = true,
  size = 'md',
  testId,
}: {
  items: ReadonlyArray<{ id?: string; title: ReactNode; body: ReactNode; open?: boolean }>;
  boxed?: boolean;
  size?: 'md' | 'sm';
  testId?: string;
}) {
  return (
    <div className={['hz-accordion', boxed ? 'hz-accordion--boxed' : '', size === 'sm' ? 'hz-accordion--sm' : ''].filter(Boolean).join(' ')} data-testid={testId}>
      {items.map((item, index) => (
        <AccordionItem key={item.id ?? index} title={item.title} open={item.open}>
          {item.body}
        </AccordionItem>
      ))}
    </div>
  );
}

export function AccordionItem({
  title,
  children,
  open,
  testId,
  triggerTestId,
}: {
  title: ReactNode;
  children: ReactNode;
  open?: boolean;
  testId?: string;
  triggerTestId?: string;
}) {
  return (
    <details className="hz-accordion__item" open={open} data-testid={testId}>
      <summary className="hz-accordion__trigger" data-testid={triggerTestId}>
        <span className="hz-accordion__title">{title}</span>
        <Icon name="caretDown" size="sm" className="hz-accordion__icon" />
      </summary>
      <div className="hz-accordion__panel">{children}</div>
    </details>
  );
}

/** One folded form or record inside a card: the dense accordion with a single item (CMPA1-011). */
export function Disclosure({ className = '', ...item }: Parameters<typeof AccordionItem>[0] & { className?: string }) {
  return (
    <div className={('hz-accordion hz-accordion--sm ' + className).trim()}>
      <AccordionItem {...item} />
    </div>
  );
}
