import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { ButtonLink } from '../../../src/ui/button.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { PageHeader, SectionHeader } from '../../../src/ui/section-header.tsx';
import { StatusBadge } from '../../../src/ui/status.tsx';
import { db } from '../../../src/db/client.ts';
import { buyerInquiries, buyerRisk, sellerInquiries, type InquirySummary } from '../../../src/marketplace/inquiries.ts';
import { DataTable, type DataColumn } from '../../../src/ui/data-table.tsx';
import { OwnerCell, RecordList, type RawSearch } from '../../../src/ui/record-list.tsx';
import { familyOfRow } from '../../../src/ui/record-list-model.ts';

export const dynamic = 'force-dynamic';

const dateTimeFa = (value: Date | null) =>
  value === null
    ? '—'
    : new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' }).format(value);

const moneyFa = (value: bigint | null) => (value === null ? 'تعیین‌نشده' : value.toLocaleString('fa-IR') + ' تومان');

/** CONVERTED (deposit paid, advert reserved) is the dictionary's RESERVED; the rest are keys as-is. */
const inquiryKey = (status: string): string => (status === 'CONVERTED' ? 'RESERVED' : status);

/** Whose move a request is, from its status alone: the seller answers an open one, the buyer pays an accepted one. */
function ownerOf(row: InquirySummary, side: 'BUYER' | 'SELLER'): 'USER' | 'COUNTERPARTY' | null {
  if (row.status === 'OPEN') return side === 'SELLER' ? 'USER' : 'COUNTERPARTY';
  if (row.status === 'ACCEPTED') return side === 'BUYER' ? 'USER' : 'COUNTERPARTY';
  return null;
}

/** A reserved deal still has a handover ahead of both sides, so it is not «بسته» yet. */
const familyOf = (row: InquirySummary, side: 'BUYER' | 'SELLER') =>
  row.status === 'CONVERTED' ? 'waiting' : familyOfRow(row.status, ownerOf(row, side));

const columnsFor = (side: 'BUYER' | 'SELLER'): readonly DataColumn<InquirySummary>[] => [
  {
    key: 'listing',
    header: 'آگهی',
    lead: true,
    cell: (row) => (
      <Link className="hz-case__name" href={'/account/purchases/' + row.id}>
        {row.listingTitleFa}
      </Link>
    ),
  },
  { key: 'status', header: 'وضعیت', cell: (row) => <StatusBadge size="sm" status={inquiryKey(row.status)} /> },
  { key: 'price', header: 'قیمت نهایی', numeric: true, cell: (row) => moneyFa(row.finalPriceToman) },
  { key: 'deposit', header: 'بیعانه', numeric: true, hideBelow: 'lg', cell: (row) => moneyFa(row.depositAmountToman) },
  { key: 'owner', header: 'اقدام بعدی با', cell: (row) => <OwnerCell owner={ownerOf(row, side)} /> },
  { key: 'deadline', header: 'مهلت پرداخت', cell: (row) => dateTimeFa(row.paymentDeadlineAt) },
];

/**
 * The two sides of one list — PROMPT-005. P05 list, two sections.
 *
 * What this account asked for, and what has been asked of it. They are the same
 * kind of row read from two directions, so they are shown together rather than
 * in two screens that drift apart.
 */
export default async function PurchasesPage({ searchParams }: { searchParams: Promise<RawSearch> }) {
  const guard = await guardRoute('/account/purchases');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const { actor } = guard;

  const [mine, incoming, risk] = await Promise.all([
    buyerInquiries(db(), actor),
    sellerInquiries(db(), actor),
    buyerRisk(db(), actor.accountId),
  ]);
  const search = await searchParams;
  const fa = (n: number) => n.toLocaleString('fa-IR');

  return (
    <PublicShell
      actor={actor}
      title="درخواست‌های خرید"
      pathname="/account/purchases"
      header={
        <PageHeader
          title="درخواست‌های خرید"
          back={{ href: '/dashboard' }}
          meta={[
            ...(mine.length > 0 ? [fa(mine.length) + ' درخواست من'] : []),
            ...(incoming.length > 0 ? [fa(incoming.length) + ' درخواست رسیده'] : []),
          ]}
        />
      }
    >
      {risk.blocked ? (
        <div data-testid="risk-notice">
          <Alert tone="warning" title="امکان ثبت درخواست تازه فعلاً بسته است">
            {risk.reasonFa}
          </Alert>
        </div>
      ) : null}

      <section className="space-y-md" aria-labelledby="my-inquiries-title">
        <SectionHeader id="my-inquiries-title" title="درخواست‌های من" countNoun="درخواست" count={mine.length > 0 ? fa(mine.length) : undefined} />
        {mine.length === 0 ? (
          <EmptyState
            icon="chatCircleDots"
            testId="my-inquiries-empty"
            title="هنوز درخواست خریدی ثبت نکرده‌اید."
            description="از بازار حیوان، آگهی موردنظر را باز کنید و درخواست خرید بفرستید."
            action={
              <ButtonLink tone="secondary" href="/animals-market">
                بازار حیوان
              </ButtonLink>
            }
          />
        ) : (
          <RecordList path="/account/purchases" search={search} name="mine" label="درخواست‌های من" rows={mine} familyOf={(row) => familyOf(row, 'BUYER')}>
            {(items) => (
              <div data-testid="my-inquiries">
                <DataTable label="درخواست‌های من" rows={items} rowKey={(row) => row.id} rowTestId={(row) => 'my-inquiry-' + row.id} open columns={columnsFor('BUYER')} />
              </div>
            )}
          </RecordList>
        )}
      </section>

      <section className="space-y-md" aria-labelledby="incoming-inquiries-title">
        <SectionHeader
          id="incoming-inquiries-title"
          title="درخواست‌های رسیده به آگهی‌های من"
          countNoun="درخواست"
          count={incoming.length > 0 ? fa(incoming.length) : undefined}
        />
        {incoming.length === 0 ? (
          <EmptyState
            icon="chatCircleDots"
            testId="incoming-inquiries-empty"
            title="درخواستی برای آگهی‌های شما ثبت نشده است."
            description="درخواست‌های خریداران برای آگهی‌های منتشرشده شما اینجا می‌آید."
          />
        ) : (
          <RecordList path="/account/purchases" search={search} name="incoming" label="درخواست‌های رسیده" rows={incoming} familyOf={(row) => familyOf(row, 'SELLER')}>
            {(items) => (
              <div data-testid="incoming-inquiries">
                <DataTable label="درخواست‌های رسیده" rows={items} rowKey={(row) => row.id} rowTestId={(row) => 'incoming-inquiry-' + row.id} open columns={columnsFor('SELLER')} />
              </div>
            )}
          </RecordList>
        )}
      </section>
    </PublicShell>
  );
}
