import Link from 'next/link';
import type { ReceiptLine } from '../billing/receipts.ts';
import { formatInstantFa } from '../content/model.ts';
import { ButtonLink } from './button.tsx';
import { DataTable } from './data-table.tsx';
import { Identifier, StatusBadge } from './status.tsx';

/**
 * DS *PaymentRow*: service and date, the `HZP-` id support asks for, the frozen
 * amount, the status, and «پرداخت دوباره» only where a payment did not go
 * through. One table for the dashboard and `/payments` (KUSR-001, CMPB-051…053).
 */
export function PaymentRows({ lines, label }: { lines: readonly ReceiptLine[]; label: string }) {
  return (
    <DataTable
      label={label}
      rows={lines}
      rowKey={(line) => line.batchId}
      columns={[
        {
          key: 'service',
          header: 'خدمت و تاریخ',
          lead: true,
          cell: (line) => (
            <span className="hz-payment">
              <Link href={'/payments/' + line.batchId} className="hz-case__name hz-payment__service" data-testid={'payment-' + line.batchId}>
                {line.serviceFa}
              </Link>
              <span className="hz-payment__date">{formatInstantFa(line.paidAt ?? line.createdAt)}</span>
            </span>
          ),
        },
        {
          key: 'reference',
          header: 'شناسه پرداخت',
          // Lifted above the phone card's stretched link, so the copy button works.
          cell: (line) =>
            line.reference ? (
              <span className="relative z-1">
                <Identifier value={line.reference} copy />
              </span>
            ) : (
              '—'
            ),
        },
        {
          key: 'amount',
          header: 'مبلغ',
          numeric: true,
          cell: (line) => <span className="hz-payment__amount">{line.totalToman.toLocaleString('fa-IR') + ' تومان'}</span>,
        },
        { key: 'status', header: 'وضعیت', cell: (line) => <StatusBadge size="sm" status={line.status} /> },
        {
          key: 'retry',
          header: 'اقدام',
          action: true,
          cell: (line) =>
            line.status === 'FAILED' || line.status === 'CANCELLED' ? (
              <ButtonLink tone="secondary" size="sm" href={line.originRoute} aria-label={'پرداخت دوباره ' + line.serviceFa}>
                پرداخت دوباره
              </ButtonLink>
            ) : null,
        },
      ]}
    />
  );
}
