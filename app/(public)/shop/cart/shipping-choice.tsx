'use client';

import { useRouter } from 'next/navigation';
import { Icon } from '../../../../src/ui/icon.tsx';

/**
 * DS *RadioCard* for one shop's shipping method (CMPB-019): a real radio in a
 * `.hz-option`, the price and preparation time under the name. The choice
 * still lives in the address, so choosing navigates to the same link the
 * server built; nothing is priced on the client.
 */
export function ShippingChoice({
  name,
  href,
  checked,
  labelFa,
  detailFa,
  testId,
}: {
  name: string;
  href: string;
  checked: boolean;
  labelFa: string;
  detailFa: string;
  testId: string;
}) {
  const router = useRouter();
  return (
    <label className="hz-option h-full w-full min-w-0" data-testid={testId}>
      <input type="radio" name={name} checked={checked} onChange={() => router.push(href, { scroll: false })} />
      <span className="hz-option__text">
        <span className="hz-option__label inline-flex items-center gap-xs">
          <Icon name="truck" size="xs" />
          {labelFa}
        </span>
        <span className="hz-option__desc">{detailFa}</span>
      </span>
    </label>
  );
}
