import Link from 'next/link';
import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { Card, CardFooter } from '../../../src/ui/card.tsx';
import { ButtonLink } from '../../../src/ui/button.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { Identifier, StatusBadge } from '../../../src/ui/status.tsx';
import { DataTable } from '../../../src/ui/data-table.tsx';
import { OwnerCell, RecordList, type RawSearch } from '../../../src/ui/record-list.tsx';
import { familyOfRow } from '../../../src/ui/record-list-model.ts';
import { PageHeader, SectionHeader } from '../../../src/ui/section-header.tsx';
import { Icon } from '../../../src/ui/icon.tsx';
import { db } from '../../../src/db/client.ts';
import { sheetBatchesOfOwner, sheetsOfOwner } from '../../../src/documents/registration-sheet.ts';
import { formatCivilDateFa } from '../../../src/domain/calendar.ts';

export const dynamic = 'force-dynamic';

const dateFa = (at: Date) => formatCivilDateFa(at.toISOString().slice(0, 10));

/** Registration sheets (P05): the requests in flight and the documents already issued. */
export default async function RegistrationPage({ searchParams }: { searchParams: Promise<RawSearch> }) {
  const guard = await guardRoute('/registration');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const [batches, sheets] = await Promise.all([
    sheetBatchesOfOwner(db(), guard.actor),
    sheetsOfOwner(db(), guard.actor),
  ]);
  const search = await searchParams;
  // Until it is paid the next move is the owner's; after that the system issues (RTU-011).
  const ownerOf = (batch: (typeof batches)[number]) => (batch.status === 'PAID' ? null : 'USER');

  return (
    <PublicShell
      actor={guard.actor}
      title="برگه ثبتی"
      pathname="/registration"
      header={
        <PageHeader
          title="برگه ثبتی"
          meta={[
            sheets.length.toLocaleString('fa-IR') + ' برگه صادرشده',
            batches.length.toLocaleString('fa-IR') + ' درخواست',
          ]}
          actions={
            <ButtonLink href="/registration/new" iconStart="plus" data-testid="start-sheet-request">
              درخواست صدور برگه ثبتی
            </ButtonLink>
          }
        />
      }
    >
      {sheets.length === 0 ? null : (
        <section aria-labelledby="issued-heading" className="space-y-lg">
          <SectionHeader id="issued-heading" title="برگه‌های صادرشده" />
          <ul className="grid gap-lg md:grid-cols-2 lg:grid-cols-3" data-testid="issued-sheets">
            {sheets.map((sheet) => (
              <li key={sheet.id} className="hz-card hz-document">
                <div className="hz-document__head">
                  <span className="hz-document__icon">
                    <Icon name="fileText" size="md" />
                  </span>
                  <div className="hz-document__titles">
                    <h3 className="hz-document__type">برگه ثبتی</h3>
                    <span className="hz-document__subject">صادرشده در {dateFa(sheet.issuedAt)}</span>
                  </div>
                </div>
                <CardFooter>
                  <Link href={'/documents/' + sheet.id} className="hz-link hz-link--standalone">
                    <Identifier value={sheet.sheetNo} />
                  </Link>
                </CardFooter>
              </li>
            ))}
          </ul>
        </section>
      )}

      {batches.length === 0 ? (
        <EmptyState
          title="درخواستی ثبت نشده است"
          description="پس از کاشت یا تأیید میکروچیپ و نمونه‌گیری، می‌توانید برای یک یا چند حیوان برگه ثبتی بگیرید."
        />
      ) : (
        <Card>
          <SectionHeader size="sm" title="درخواست‌های صدور" />
          <div className="mt-md">
            <RecordList path="/registration" search={search} label="درخواست‌های صدور" rows={batches} familyOf={(batch) => familyOfRow(batch.status, ownerOf(batch))}>
              {(items) => (
                <div data-testid="sheet-batches">
                  <DataTable
                    label="درخواست‌های صدور برگه ثبتی"
                    rows={items}
                    rowKey={(batch) => batch.id}
                    open
                    columns={[
                      {
                        key: 'request',
                        header: 'درخواست',
                        lead: true,
                        cell: (batch) => (
                          <Link href={'/registration/' + batch.id} className="hz-case__name">
                            درخواست {dateFa(batch.createdAt)}
                          </Link>
                        ),
                      },
                      { key: 'status', header: 'پرداخت', cell: (batch) => <StatusBadge size="sm" status={batch.status} /> },
                      { key: 'owner', header: 'اقدام بعدی با', cell: (batch) => <OwnerCell owner={ownerOf(batch)} /> },
                    ]}
                  />
                </div>
              )}
            </RecordList>
          </div>
        </Card>
      )}
    </PublicShell>
  );
}
