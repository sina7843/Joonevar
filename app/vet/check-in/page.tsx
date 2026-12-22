import { guardRoute } from '../../../src/authz/guard.ts';
import { AccessDenied } from '../../../src/ui/access-denied.tsx';
import { PublicShell } from '../../../src/ui/shell.tsx';
import { Alert } from '../../../src/ui/alert.tsx';
import { EmptyState } from '../../../src/ui/states.tsx';
import { db } from '../../../src/db/client.ts';
import { myLocations, vetQueue } from '../../../src/vets/visits.ts';
import { SERVICE_TYPE_FA } from '../../../src/domain/referral.ts';
import { Countdown } from '../../../src/ui/countdown.tsx';
import { PageHeader, SectionHeader } from '../../../src/ui/section-header.tsx';
import { CheckInDesk } from './check-in-desk.tsx';

export const dynamic = 'force-dynamic';

/**
 * The check-in desk — §11.3.
 *
 * One field takes the code, whether a scanner typed it or a person did: QR and
 * manual entry are two renderings of the same value, so there is one input and
 * one server path behind it.
 */
export default async function CheckInPage() {
  const guard = await guardRoute('/vet/check-in');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;

  const [locations, queue] = await Promise.all([myLocations(db(), guard.actor), vetQueue(db(), guard.actor)]);
  // K12 side column (KUSR-036): visits whose code is still to come, nearest deadline first. Service and place
  // only: the animal and its owner stay hidden until check-in.
  const waiting = queue
    .filter((row) => row.request.status === 'ACTIVE' && row.referral !== null)
    .sort((a, b) => a.referral!.expiresAt.getTime() - b.referral!.expiresAt.getTime());
  const today = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Tehran' }).format(new Date());

  return (
    <PublicShell
      actor={guard.actor}
      title="پذیرش"
      pathname="/vet/check-in"
      header={<PageHeader title="پذیرش" meta={[today, ...(queue[0] ? [queue[0].vetNameFa] : [])]} />}
    >
      <div className="space-y-lg">
        <Alert tone="info" title="کد باید به همین مرکز تعلق داشته باشد">
          کد مراجعه برای همان حیوان، همان دامپزشک و همان مرکز صادر شده است و فقط یک بار پذیرفته می‌شود.
        </Alert>

        {locations.length === 0 ? (
          <EmptyState
            title="مرکزی برای شما ثبت نشده است"
            description="تا ثبت مرکز و پروانه معتبر آن توسط سوپرادمین، پذیرش مراجعه ممکن نیست."
          />
        ) : (
          <div className="grid gap-xl lg:grid-cols-12 lg:items-start">
            <div className="min-w-0 lg:col-span-7">
              <CheckInDesk locations={locations.map((l) => ({ id: l.id, nameFa: l.nameFa }))} />
            </div>
            <section className="hz-card min-w-0 lg:col-span-5" aria-labelledby="waiting-title" data-testid="check-in-waiting">
              <SectionHeader size="sm" id="waiting-title" title="در انتظار پذیرش" count={waiting.length.toLocaleString('fa-IR')} />
              {waiting.length === 0 ? (
                <p className="mt-md hz-body-sm text-text-secondary">درخواستی منتظر پذیرش نیست.</p>
              ) : (
                <ul className="mt-md divide-y divide-border-subtle">
                  {waiting.map((row) => (
                    <li key={row.request.id} className="space-y-2xs py-md">
                      <p className="text-label-sm">{SERVICE_TYPE_FA[row.request.serviceType]}</p>
                      <p className="hz-caption">{row.locationNameFa}</p>
                      <Countdown deadline={row.referral!.expiresAt} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
