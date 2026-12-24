'use client';

import { Button } from './button.tsx';

/** DS document toolbar «چاپ»: prints the page; the sheet's own print rules hide the chrome. */
export function PrintButton({ tone = 'secondary', size = 'md' }: { tone?: 'primary' | 'secondary'; size?: 'sm' | 'md' }) {
  return (
    <Button tone={tone} size={size} iconStart="printer" onClick={() => window.print()} data-testid="print-document">
      چاپ
    </Button>
  );
}
