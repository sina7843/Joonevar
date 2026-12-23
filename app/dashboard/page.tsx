import { guardRoute } from '../../src/authz/guard.ts';
import { AccessDenied } from '../../src/ui/access-denied.tsx';
import { PublicShell } from '../../src/ui/shell.tsx';
import Link from 'next/link';
import { AnimalCard, LockedServiceCard, RequestCard, ServiceCard } from '../../src/ui/card.tsx';
import { SectionHeader, PageHeader } from '../../src/ui/section-header.tsx';
import { Icon } from '../../src/ui/icon.tsx';
import { ButtonLink } from '../../src/ui/button.tsx';
import { Identifier, StatusBadge } from '../../src/ui/status.tsx';
import { Alert } from '../../src/ui/alert.tsx';
import { StateBox } from '../../src/ui/states.tsx';
import { Avatar, initialsOf } from '../../src/ui/avatar.tsx';
import { PaymentRows } from '../../src/ui/payment-rows.tsx';
import { CONTEXT_LABEL_FA } from '../../src/ui/role-switcher.tsx';
import { RequestStatusBadge } from '../requests/status-badges.tsx';
import { db } from '../../src/db/client.ts';
import { readMoney } from '../../src/settings/service.ts';
import { unreadCount, unreadTitles } from '../../src/notifications/service.ts';
import { myPayments } from '../../src/billing/receipts.ts';
import { findProfile } from '../../src/identity/account.ts';
import { findCase } from '../../src/identity/kyc.ts';
import { membershipFee, membershipRenewalFee, membershipStanding } from '../../src/billing/membership.ts';
import { listAnimals } from '../../src/animals/service.ts';
import { inArray } from 'drizzle-orm';
import { referenceBreeds } from '../../src/db/schema/core.ts';
import { myCases } from '../../src/cases/mine.ts';
import { ageInDays } from '../../src/ui/queue.tsx';
import { associationQueues, geneticsQueues } from '../../src/operations/service.ts';
import { formatCivilDateFa } from '../../src/domain/calendar.ts';
import { professionalDashboard } from '../../src/vets/professional-profile.ts';

/** The dashboard is a summary; the full lists live on their own pages. */
const ANIMALS_ON_DASHBOARD = 3;
const REQUESTS_ON_DASHBOARD = 3;
import { eligibilitySummary, vetEligibilityFor } from '../../src/domain/eligibility/service.ts';
import type { Actor } from '../../src/authz/actor.ts';
import type { ServiceName } from '../../src/domain/eligibility/rules.ts';
import type { IconName } from '../../src/ui/icon-paths.ts';

export const dynamic = 'force-dynamic';

/**
 * Dashboard — §8.
 *
 * It answers the four required questions from persisted state: what the
 * membership status is, what each animal has completed, which services are
 * open, and who the next action belongs to. Every lock below comes from the
 * shared server rule, so a card and a refused request can never disagree.
 */
const SERVICE_CARDS: ReadonlyArray<{
  service: ServiceName;
  label: string;
  description: string;
  href: string;
  icon: IconName;
}> = [
  {
    service: 'ANIMAL_REGISTRATION',
    label: 'ثبت حیوان هم‌زیست',
    icon: 'pawPrint',
    description: 'پس از تأیید احراز هویت باز می‌شود؛ برای این کار عضویت لازم نیست.',
    href: '/animals/new',
  },
  /*
   * §13 and Flow Map section 02 are one service, not two. The chain is: choose
   * animals, choose implant or verification per animal, choose the trusted vet,
   * get the referral, have the chip and the mandatory sample done at the visit,
   * pay once, and receive an independent sheet per animal. Offering the visit
   * as its own dashboard service made step 4 look like a separate errand the
   * person had to complete before the sheet would unlock — §5 lists no such
   * service. It stays reachable from inside the flow, per animal.
   */
  {
    service: 'REGISTRATION_SHEET',
    label: 'برگه ثبتی',
    icon: 'stamp',
    description: 'میکروچیپ و نمونه‌گیری نزد دامپزشک معتمد، پرداخت گروهی و صدور برگه هر حیوان — یک مسیر.',
    href: '/registration/new',
  },
  {
    service: 'PEDIGREE',
    label: 'دریافت شجره‌نامه',
    icon: 'certificate',
    description: 'با نمونه موجود همان حیوان و برگه ثبتی صادرشده.',
    href: '/pedigree',
  },
  {
    service: 'KENNEL',
    label: 'شروع ثبت کنل',
    icon: 'house',
    description: 'برای پرورش‌دهنده، با حداقل یک برگه ثبتی.',
    href: '/kennels',
  },
  {
    service: 'MATING_PERMIT',
    label: 'مجوز جفت‌گیری',
    icon: 'shieldCheck',
    description: 'برای دو حیوان شجره‌دار با تأیید طرفین.',
    href: '/mating/permits/new',
  },
  {
    service: 'PERSONAL_DECLARATION',
    label: 'اعلام توافق شخصی جفت‌گیری',
    icon: 'clipboardText',
    description: 'ثبت وجود توافق، جدا از مسیر رسمی و بدون پرداخت.',
    href: '/declaration/new',
  },
];

/**
 * D11: the operational environments are separate, and they are not a public
 * role switch — but an operator still has to be able to reach the one they are
 * entitled to. Without this, signing in as an operator landed on the citizen
 * dashboard with a membership card and locked citizen services, and the only
 * way into their own panel was to type its address. Operational work has never
 * depended on association membership; the server checks the role, and only the
 * role, on every one of these routes.
 */
const OPS_ENVIRONMENTS: ReadonlyArray<{
  role: 'ASSOCIATION_OPERATOR' | 'GENETICS_OPERATOR' | 'SUPERADMIN' | 'AUTHOR' | 'CONTENT_ADMIN';
  label: string;
  description: string;
  href: string;
}> = [
  {
    role: 'ASSOCIATION_OPERATOR',
    label: 'محیط عملیاتی انجمن',
    description: 'صف‌های احراز هویت، عضویت، کنل، مجوز جفت‌گیری و درخواست‌های پستی.',
    href: '/assoc',
  },
  {
    role: 'GENETICS_OPERATOR',
    label: 'محیط عملیاتی مرکز ژنتیک',
    description: 'فیش‌ها، نمونه‌ها، نتایج و اعتراض‌ها.',
    href: '/genetics',
  },
  {
    role: 'SUPERADMIN',
    label: 'محیط سوپرادمین',
    description: 'تنظیمات، دامپزشکان معتمد، نژادها و تاریخچه.',
    href: '/admin',
  },
  {
    role: 'AUTHOR',
    label: 'محیط نویسنده',
    description: 'نوشتن، زمان‌بندی و انتشار آموزش و خبر.',
    href: '/author',
  },
  {
    role: 'CONTENT_ADMIN',
    label: 'محیط ادمین محتوا',
    description: 'همه محتوا، پنهان‌سازی، بایگانی، حذف نرم و دسته‌ها.',
    href: '/content',
  },
];

/** What waits in an environment this account may open; the queue reads need that environment's own context. */
async function queueOf(actor: Actor, role: (typeof OPS_ENVIRONMENTS)[number]['role']): Promise<{ waiting: number; days: number | null } | null> {
  const read = role === 'ASSOCIATION_OPERATOR' ? associationQueues : role === 'GENETICS_OPERATOR' ? geneticsQueues : null;
  if (!read) return null;
  const queues = await read(db(), { ...actor, context: role });
  const oldest = queues.flatMap((queue) => (queue.oldestAt ? [queue.oldestAt.getTime()] : []));
  return {
    waiting: queues.reduce((sum, queue) => sum + queue.waiting, 0),
    days: oldest.length === 0 ? null : ageInDays(new Date(Math.min(...oldest))),
  };
}

/** The identity step still open for the person, or null when it is sent or approved (KUSR-011). */
function identityGap(status: string | null): { text: string; action: string } | null {
  if (status === 'UNDER_REVIEW' || status === 'APPROVED') return null;
  if (status === 'NEEDS_CORRECTION') return { text: 'انجمن برای احراز هویت شما اصلاح خواسته است. پس از اصلاح و ارسال دوباره، بررسی ادامه پیدا می‌کند.', action: 'اصلاح احراز هویت' };
  if (status === 'REJECTED') return { text: 'احراز هویت شما پذیرفته نشده است. دلیل و قدم بعد در صفحه احراز هویت آمده است.', action: 'مشاهده احراز هویت' };
  return { text: 'احراز هویت شما هنوز ارسال نشده است. ثبت حیوان و درخواست‌ها پس از تأیید آن باز می‌شوند.', action: 'تکمیل احراز هویت' };
}

export default async function DashboardPage() {
  const guard = await guardRoute('/dashboard');
  if (!guard.ok) return <AccessDenied error={guard.denied} />;
  const { actor } = guard;

  const profile = await findProfile(db(), actor.accountId);
  const membership = await membershipStanding(db(), actor.accountId);
  const { services } = await eligibilitySummary(db(), actor.accountId);
  const vet = actor.context === 'TRUSTED_VET' ? await vetEligibilityFor(db(), actor.accountId) : null;
  const professional = await professionalDashboard(db(), actor);

  // One authoritative answer, already aware of a period that has run out (PROMPT-009).
  const membershipActive = membership.valid;

  const [myAnimals, cases, kyc, fee] = await Promise.all([
    listAnimals(db(), actor),
    myCases(db(), actor),
    findCase(db(), actor.accountId),
    membership.kind === 'RENEWAL' ? membershipRenewalFee(db()) : membershipFee(db()),
  ]);
  // §8: "active" means somebody still has a move; a finished case belongs to
  // the animal's file, not to the list of what is waiting for someone.
  const activeCases = cases.flatMap((entry) => (entry.owner === null ? [] : [{ ...entry, owner: entry.owner }]));

  const operational = OPS_ENVIRONMENTS.filter((environment) =>
    actor.activeRoles.includes(environment.role),
  );

  // What is waiting for this person, and the money side of their own account
  // (PROMPT-015). Both were missing from the dashboard entirely.
  const [unread, latest, payments, environments] = await Promise.all([
    unreadCount(db(), actor),
    unreadTitles(db(), actor),
    myPayments(db(), actor, { page: 1, pageSize: 3 }),
    Promise.all(operational.map(async (environment) => ({ ...environment, queue: await queueOf(actor, environment.role) }))),
  ]);

  const open = SERVICE_CARDS.filter((entry) => services[entry.service].allowed);
  // K2 service cards carry their tariff from the managed fee table (KUSR-008):
  // «تعیین‌نشده» while unset, a fee-less service says so, nothing is invented.
  const FEE_KEY: Partial<Record<ServiceName, string>> = {
    REGISTRATION_SHEET: 'fee.registration_sheet_toman',
    PEDIGREE: 'fee.pedigree_toman',
    KENNEL: 'fee.kennel_registration_toman',
    MATING_PERMIT: 'fee.mating_permit_toman',
  };
  const fees = new Map(
    await Promise.all(
      SERVICE_CARDS.map(async (entry) => {
        const key = FEE_KEY[entry.service];
        if (!key) return [entry.service, entry.service === 'PERSONAL_DECLARATION' ? 'بدون پرداخت' : undefined] as const;
        const money = await readMoney(db(), key);
        return [entry.service, money.configured ? money.toman.toLocaleString('fa-IR') + ' تومان' : null] as const;
      }),
    ),
  );
  const locked = SERVICE_CARDS.flatMap((entry) => {
    const eligibility = services[entry.service];
    return eligibility.allowed ? [] : [{ entry, lock: eligibility.lock }];
  });

  const gap = identityGap(kyc?.status ?? null);
  const isNew = profile === null && myAnimals.length === 0 && cases.length === 0;
  const membershipPrice = membership.pendingAmountToman ? BigInt(membership.pendingAmountToman) : fee.configured ? fee.toman : null;
  const greeting = profile === null ? 'سلام' : 'سلام، ' + profile.firstName;
  // K2 animal row: breed and sex, not the generation code (KUSR-005).
  const shownAnimals = myAnimals.slice(0, ANIMALS_ON_DASHBOARD);
  const breedIds = [...new Set(shownAnimals.map((animal) => animal.breedId).filter((id): id is string => id !== null))];
  const breedName = new Map(
    breedIds.length === 0
      ? []
      : (await db().select({ id: referenceBreeds.id, nameFa: referenceBreeds.nameFa }).from(referenceBreeds).where(inArray(referenceBreeds.id, breedIds))).map(
          (row) => [row.id, row.nameFa] as const,
        ),
  );
  const SEX_FA: Record<string, string> = { MALE: 'نر', FEMALE: 'ماده' };
  const today = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  /*
   * K2 (P04 user dashboard): greeting header, alerts, operational environments,
   * payments and membership, animals and active requests side by side
   * from 1024px, then the services grid with locked services in place.
   */
  return (
    <PublicShell
      actor={actor}
      title="داشبورد"
      pathname="/dashboard"
      unreadCount={unread}
      primaryAction={services.ANIMAL_REGISTRATION.allowed ? { href: '/animals/new', label: 'ثبت حیوان', icon: 'plus' } : undefined}
      header={
        <PageHeader
          avatar={<Avatar size="lg" initial={initialsOf(profile === null ? '' : profile.firstName + ' ' + profile.lastName)} fileId={profile?.avatarFileId ?? null} />}
          title={<span data-testid="dashboard-greeting">{greeting}</span>}
          // A new account is not told it has «۰ حیوان / ۰ درخواست فعال» (KUSR-009).
          meta={[
            today,
            ...(myAnimals.length > 0 ? [myAnimals.length.toLocaleString('fa-IR') + ' حیوان'] : []),
            ...(activeCases.length > 0 ? [activeCases.length.toLocaleString('fa-IR') + ' درخواست فعال'] : []),
            ...(isNew ? ['حساب تازه'] : []),
            ...(operational.length > 0 ? [['کاربر', ...operational.map((environment) => CONTEXT_LABEL_FA[environment.role])].join(' و ')] : []),
          ]}
        />
      }
    >
      <div className="space-y-xl">
        {unread > 0 ? (
          <div className="hz-alert hz-alert--info hz-alert--inline-action" role="status">
            <Icon name="bell" size="sm" className="hz-alert__icon" />
            <div className="hz-alert__body">
              <span className="hz-alert__title">{unread.toLocaleString('fa-IR') + ' اعلان خوانده‌نشده دارید'}</span>
              <span data-testid="dashboard-unread" className="flex flex-col">
                {latest.map((title, index) => (
                  <span key={index}>{title}</span>
                ))}
              </span>
            </div>
            <div className="hz-alert__actions">
              <ButtonLink tone="secondary" size="sm" href="/notifications">
                مشاهده اعلان‌ها
              </ButtonLink>
            </div>
          </div>
        ) : null}

        {gap ? (
          <Alert
            tone="warning"
            title="حساب شما هنوز کامل نیست"
            action={
              <ButtonLink tone="secondary" size="sm" href="/account/kyc">
                {gap.action}
              </ButtonLink>
            }
          >
            {gap.text}
          </Alert>
        ) : null}

        {/*
          * D11: an operator reaches their own environment from here; the
          * environments are not a public role switch (RoleSwitcher › role list).
          */}
        {operational.length > 0 ? (
          <section aria-labelledby="ops-heading" className="hz-card">
            <SectionHeader size="sm" id="ops-heading" title="محیط‌های عملیاتی شما" />
            <ul className="hz-role-list">
              {environments.map((environment) => (
                <li key={environment.href}>
                  <Link className="hz-role-link" href={environment.href} data-testid={'ops-entry-' + environment.role}>
                    <span className="hz-role-link__icon">
                      <Icon name="buildings" size="md" />
                    </span>
                    <span className="hz-role-link__text">
                      <span className="hz-role-link__name">{environment.label}</span>
                      <span className="hz-role-link__role">
                        {environment.queue?.days != null
                          ? CONTEXT_LABEL_FA[environment.role] +
                            '؛ ' +
                            (environment.queue.days > 0
                              ? 'قدیمی‌ترین پرونده ' + environment.queue.days.toLocaleString('fa-IR') + ' روز منتظر است'
                              : 'قدیمی‌ترین پرونده امروز رسیده است')
                          : environment.description}
                      </span>
                    </span>
                    <span className="hz-role-link__end">
                      {environment.queue && environment.queue.waiting > 0 ? (
                        <span className="hz-count">
                          {environment.queue.waiting.toLocaleString('fa-IR')}
                          <span className="hz-visually-hidden"> پرونده در صف</span>
                        </span>
                      ) : null}
                      <Icon name="caretRight" size="sm" mirror />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {vet !== null && vet.reasonFa !== null ? (
          <Alert
            tone="warning"
            title="پذیرش کار جدید متوقف است"
            action={
              <>
                {membershipActive ? null : (
                  <ButtonLink tone="secondary" size="sm" href="/membership">
                    ازسرگیری پذیرش
                  </ButtonLink>
                )}
                <ButtonLink tone="ghost" size="sm" href="/vet">
                  مشاهده صف مراجعه‌ها
                </ButtonLink>
              </>
            }
          >
            {vet.reasonFa}
          </Alert>
        ) : null}

        {/* The payments table needs the full width; its empty state shares the row with membership (K2-ops). */}
        <div className={payments.items.length === 0 ? 'grid gap-xl lg:grid-cols-2 lg:items-start' : 'space-y-xl'}>
          <section aria-labelledby="payments-heading" className="hz-card">
            <SectionHeader
              size="sm"
              id="payments-heading"
              title="پرداخت‌ها"
              count={payments.items.length > 0 ? payments.items.length.toLocaleString('fa-IR') + ' پرداخت اخیر' : undefined}
              link={{ href: '/payments', label: 'تاریخچه پرداخت' }}
            />
            {payments.items.length === 0 ? (
              <StateBox compact icon="receipt" title="هنوز پرداختی ندارید">
                رسید هر پرداخت با شناسه پیگیری اینجا می‌ماند.
              </StateBox>
            ) : (
              <div data-testid="dashboard-payments">
                <PaymentRows label="پرداخت‌های اخیر، جدیدترین در بالا" lines={payments.items} />
              </div>
            )}
          </section>

          <section aria-labelledby="membership-heading" className="hz-card">
            <SectionHeader
              size="sm"
              id="membership-heading"
              title="عضویت انجمن"
              end={
                <span data-testid="dashboard-membership-status">
                  <StatusBadge
                    status={
                      membership.status === 'APPROVED_AWAITING_PAYMENT'
                        ? 'AWAITING_PAYMENT'
                        : membership.status === 'PAYMENT_PENDING'
                          ? 'PENDING_PAYMENT'
                          : membership.status
                    }
                  />
                </span>
              }
            />
            {membershipActive ? (
              <dl className="hz-kv hz-kv--2col">
                <div className="hz-kv__row">
                  <dt className="hz-kv__key">نوع عضویت</dt>
                  <dd className="hz-kv__value" data-testid="dashboard-membership-note">
                    {membership.lifetime ? 'مادام‌العمر' : membership.endsAt ? 'معتبر تا ' + formatCivilDateFa(membership.endsAt.slice(0, 10)) : 'معتبر'}
                  </dd>
                </div>
                <div className="hz-kv__row">
                  <dt className="hz-kv__key">شماره عضویت</dt>
                  <dd
                    className={membership.membershipNo ? 'hz-kv__value' : 'hz-kv__value hz-kv__value--empty'}
                    data-testid="dashboard-membership-number"
                  >
                    {membership.membershipNo ? <Identifier value={membership.membershipNo} /> : 'در انتظار صدور — خدمات فعال شما متوقف نمی‌شود'}
                  </dd>
                </div>
                {membership.activatedAt ? (
                  <div className="hz-kv__row">
                    <dt className="hz-kv__key">از تاریخ</dt>
                    <dd className="hz-kv__value">{formatCivilDateFa(membership.activatedAt.toISOString().slice(0, 10))}</dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <>
                <p className="hz-body-sm" data-testid="dashboard-membership-note">
                  {membership.status === 'NONE'
                    ? 'عضو انجمن نیستید. برای ثبت حیوان عضویت لازم نیست.'
                    : (membership.statusReasonFa ?? 'عضویت پس از بررسی انجمن و پرداخت تأییدشده فعال می‌شود.')}
                </p>
                <div className="hz-card__footer">
                  <span className={membershipPrice === null ? 'hz-service__price hz-service__price--unset' : 'hz-service__price'}>
                    {membershipPrice === null ? 'تعیین‌نشده' : membershipPrice.toLocaleString('fa-IR') + ' تومان'}
                  </span>
                  <Link href="/membership" className="hz-link hz-link--standalone">
                    {membership.status === 'NONE' ? 'درخواست عضویت' : 'پیگیری عضویت'}
                    <Icon name="arrowRight" size="xs" mirror />
                  </Link>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="grid gap-xl lg:grid-cols-2 lg:items-start">
          {/*
            * §8: what each animal has completed, from the database. The two
            * marketplace entries stay reachable from here (Phase 3 PROMPT-003,
            * Phase 4 PROMPT-002).
            */}
          <section aria-labelledby="animals-heading" className="hz-card">
            <SectionHeader
              size="sm"
              id="animals-heading"
              title="حیوان‌های من"
              count={myAnimals.length > 0 ? myAnimals.length.toLocaleString('fa-IR') + ' حیوان' : undefined}
              link={myAnimals.length > 0 ? { href: '/animals', label: 'همه' } : undefined}
            />
            {myAnimals.length === 0 ? (
              <StateBox
                compact
                icon="pawPrint"
                title="هنوز حیوانی ثبت نکرده‌اید"
                action={
                  services.ANIMAL_REGISTRATION.allowed ? (
                    <ButtonLink tone="secondary" href="/animals/new" size="sm" iconStart="plus">
                      ثبت حیوان
                    </ButtonLink>
                  ) : undefined
                }
              >
                {services.ANIMAL_REGISTRATION.allowed
                  ? 'هر مرحله ثبت ذخیره می‌شود و بعداً ادامه می‌دهید.'
                  : 'پس از تأیید احراز هویت، می‌توانید حیوان خود را در هم‌زیست ثبت کنید.'}
              </StateBox>
            ) : (
              <ul data-testid="dashboard-animals">
                {shownAnimals.map((animal) => (
                  <li key={animal.id}>
                    <AnimalCard
                      name={animal.name ?? 'بدون نام'}
                      speciesBreed={
                        [animal.breedId ? breedName.get(animal.breedId) : null, animal.sex ? SEX_FA[animal.sex] : null].filter(Boolean).join('، ') ||
                        'نژاد و جنس هنوز ثبت نشده'
                      }
                      petId={animal.petId}
                      // A registered animal is the norm and needs no badge; a draft says so.
                      status={animal.status === 'REGISTERED' ? undefined : animal.status}
                      imageSrc={animal.photoFileId ? '/api/files/' + animal.photoFileId : null}
                      href={animal.status === 'REGISTERED' ? '/animals/' + animal.id : '/animals/' + animal.id + '/edit'}
                    />
                  </li>
                ))}
              </ul>
            )}
            <div className="hz-card__footer">
              {services.ANIMAL_REGISTRATION.allowed && myAnimals.length > 0 ? (
                <ButtonLink tone="secondary" size="sm" href="/animals/new" iconStart="plus">
                  ثبت حیوان
                </ButtonLink>
              ) : null}
              <Link href="/account/listings" className="hz-link" data-testid="dashboard-listings-link">
                آگهی‌های فروش
              </Link>
              <Link href="/account/mating-finder" className="hz-link" data-testid="dashboard-finder-link">
                جفت‌یابی
              </Link>
            </div>
          </section>

          <section aria-labelledby="requests-heading" className="hz-card">
            <SectionHeader
              size="sm"
              id="requests-heading"
              title="درخواست‌های فعال"
              count={activeCases.length > 0 ? activeCases.length.toLocaleString('fa-IR') + ' درخواست' : undefined}
              link={cases.length > 0 ? { href: '/requests', label: 'همه درخواست‌ها' } : undefined}
            />
            {activeCases.length === 0 ? (
              <StateBox compact icon="clipboardText" title={cases.length === 0 ? 'هنوز درخواستی ندارید' : 'درخواست فعالی ندارید'}>
                درخواست‌های مراجعه، برگه ثبتی، شجره‌نامه و مجوز جفت‌گیری پس از ثبت اینجا دیده می‌شوند.
              </StateBox>
            ) : (
              <ul className="divide-y divide-border-subtle" data-testid="dashboard-requests">
                {activeCases.slice(0, REQUESTS_ON_DASHBOARD).map((entry) => (
                  <li key={entry.key} className="py-md first:pt-0 last:pb-0">
                    <RequestCard
                      title={entry.titleFa}
                      requestCode={entry.code}
                      subject={entry.subjectFa}
                      badge={<RequestStatusBadge status={entry.status} />}
                      owner={entry.owner}
                      deadline={entry.deadline}
                      updatedAt={entry.updatedAt}
                      note={entry.noteFa}
                      amountToman={entry.amountToman}
                      resumeHref={entry.href}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section aria-labelledby="services-heading">
          <SectionHeader size="sm" id="services-heading" title="سرویس‌ها" />
          {open.length === 0 && locked.length > 0 ? (
            <p className="mb-md text-body-sm text-text-secondary" data-testid="no-open-service">
              هنوز هیچ سرویسی برای شما باز نیست. با انجام کار زیر، سرویس‌های وابسته به آن باز می‌شوند.
            </p>
          ) : null}
          <div className="grid gap-lg md:grid-cols-2 lg:grid-cols-3">
            {open.map((entry) => (
              <ServiceCard key={entry.service} label={entry.label} description={entry.description} href={entry.href} icon={entry.icon} price={fees.get(entry.service)} />
            ))}
            {locked.map(({ entry, lock }) => (
              <LockedServiceCard key={entry.service} serviceLabel={entry.label} lock={lock} price={fees.get(entry.service)} />
            ))}
            {/* Phase 2.5 PROMPT-004: an offer, never a gate; choosing no veterinary path is a complete answer. */}
            {actor.context === 'USER' && professional.profile === null && professional.cases.length === 0 ? (
              <ServiceCard
                testId="dashboard-vet-path"
                label="مسیر حرفه‌ای دامپزشکی"
                description="برای دانشجو یا دکتر دامپزشک. انتخاب آن اختیاری است و حساب شما همان می‌ماند."
                href="/account/vet-profile"
              />
            ) : null}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
