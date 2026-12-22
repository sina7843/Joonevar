import Link from 'next/link';
import { vetQueueCount } from '../vets/visits.ts';
import { ownedSpaces } from './owned-spaces.ts';
import { ButtonLink } from './button.tsx';
import { Fragment, type ReactNode } from 'react';
import { cookies } from 'next/headers';
import { Logo } from './logo.tsx';
import { PageHeader } from './section-header.tsx';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';
import { RoleSwitcher, CONTEXT_LABEL_FA, environmentName, hasRoleChoice } from './role-switcher.tsx';
import { Avatar } from './avatar.tsx';
import { AccountPopover, NavDrawer, SidebarCollapse, SidebarNav, SignOutRow, type ShellNavSection } from './shell-client.tsx';
import type { Actor, ActorContextName } from '../authz/actor.ts';
import { canReadSettingGroup } from '../authz/policy.ts';
import { hasMarketplaceCapability } from '../marketplace/model.ts';
import { hasFinderCapability } from '../finder/model.ts';
import { eq } from 'drizzle-orm';
import { db } from '../db/client.ts';
import { accounts } from '../db/schema/core.ts';
import { findProfile, findResidence } from '../identity/account.ts';
import { signOutAction } from '../identity/sign-out-action.ts';
import { listForActor, unreadCount as countUnread } from '../notifications/service.ts';
import { BellPanel, type BellItem } from './bell-panel.tsx';
import { ToastRegion } from './toast.tsx';
import { ageState, associationQueues, countsByHref, geneticsQueues, reviewClock } from '../operations/service.ts';
import { ageInDays } from './queue.tsx';

/**
 * The application shells — DS *Shells*, *PublicShell*, *OpsShell* (v1.0.3).
 *
 * Chrome is cream, the page is white, lines not shadows. PublicShell: a 264px
 * sidebar from 1024px, a top bar, and the four-tab bar below 1024px. OpsShell:
 * the grouped 248px sidebar from 1024px, a 72px rail from 768px, and a Drawer
 * below that. The shell follows the route, never the person.
 */

export interface NavItem {
  readonly href: string;
  readonly label: string;
  /** DS *Iconography*: one of the approved glyphs. */
  readonly icon: IconName;
  /** Sidebar group label (Shells › OpsShell sidebar, 8 items or more). */
  readonly group?: string;
  readonly count?: number;
  readonly overdue?: boolean;
}

/**
 * Sidebar counters (SHL-003): the waiting count of each queue the item opens,
 * from the same queries as the environment home's QueueTiles, flagged when the
 * oldest case is past the review deadline (unset deadline = never flagged).
 */
async function withCounts(actor: Actor, nav: readonly NavItem[]): Promise<readonly NavItem[]> {
  const context = actor.context as ActorContextName;
  if (context !== 'ASSOCIATION_OPERATOR' && context !== 'GENETICS_OPERATOR') return nav;
  const database = db();
  // A counter is a convenience: if it cannot be read, the navigation still renders without it.
  const loaded = await Promise.all([
    context === 'ASSOCIATION_OPERATOR' ? associationQueues(database, actor) : geneticsQueues(database, actor),
    reviewClock(database),
  ]).catch(() => null);
  if (!loaded) return nav;
  const [queues, clock] = loaded;
  const byHref = countsByHref(queues);
  return nav.map((item) => {
    const entry = byHref.get(item.href);
    if (!entry || entry.waiting === 0 || item.href === nav[0]?.href) return item;
    return { ...item, count: entry.waiting, overdue: ageState(ageInDays(entry.oldestAt), clock) === 'overdue' };
  });
}

/** Up to two initials from a Persian name («سارا احمدی» → «س‌ا»), DS Avatar (CMPA1-026). */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.length === 0 ? 'ح' : words.slice(0, 2).map((word) => word.charAt(0)).join('\u200c');
}

interface Person {
  readonly name: string;
  readonly initial: string;
  readonly avatarFileId: string | null;
  readonly role: string;
  readonly roleCity: string;
  readonly mobile: string | null;
}

async function who(actor: Actor): Promise<Person> {
  const [profile, residence, [account]] = await Promise.all([
    findProfile(db(), actor.accountId),
    findResidence(db(), actor.accountId),
    db().select({ mobile: accounts.mobile }).from(accounts).where(eq(accounts.id, actor.accountId)),
  ]);
  const name = profile === null ? 'حساب من' : profile.firstName + ' ' + profile.lastName;
  const roleFa = CONTEXT_LABEL_FA[actor.context as ActorContextName];
  // PublicShell user box: «نقش · شهر», the role alone when no city is on file (SHL-024).
  return {
    name,
    initial: initialsOf(name),
    avatarFileId: profile?.avatarFileId ?? null,
    role: roleFa,
    roleCity: residence?.city ? roleFa + '، ' + residence.city : roleFa,
    mobile: account?.mobile ?? null,
  };
}

/**
 * DS *AccountMenu* panel: who is signed in, the account links, the roles and
 * environments when there is a choice, and «خروج» last. The same rows are the
 * popover's content and the foot of the operational navigation drawer.
 */
function AccountItems({ actor, person, environment, idBase }: { actor: Actor; person: Person; environment?: string; idBase: string }) {
  const links: readonly { href: string; label: string; icon: IconName }[] = [
    { href: '/account/profile', label: 'پروفایل', icon: 'user' },
    // The operational top bar leaves out the citizen's own KYC (AccountMenu preview).
    ...(environment ? [] : [{ href: '/account/kyc', label: 'احراز هویت', icon: 'identificationCard' as const }]),
    { href: '/notifications', label: 'اعلان‌ها', icon: 'bell' },
  ];
  return (
    <>
      <div className="hz-menu__head">
        <Avatar initial={person.initial} fileId={person.avatarFileId} />
        <span className="hz-menu__head-text">
          <span className="hz-menu__head-name">{person.name}</span>
          <span className="hz-menu__head-sub">
            {person.role}
            {person.mobile ? (
              <>
                {'، '}
                <bdi className="hz-id" dir="ltr">
                  {person.mobile}
                </bdi>
              </>
            ) : null}
          </span>
        </span>
      </div>
      <ul className="hz-menu__list">
        {links.map((link) => (
          <li key={link.href}>
            <Link className="hz-menu__action" href={link.href}>
              <Icon name={link.icon} size="sm" />
              <span className="hz-menu__action-label">{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      {hasRoleChoice(actor.activeRoles) ? (
        <>
          <div className="hz-menu__sep" role="separator" />
          <RoleSwitcher activeRoles={actor.activeRoles} active={actor.context} environment={environment} idBase={idBase} />
        </>
      ) : null}
      <div className="hz-menu__sep" role="separator" />
      <form action={signOutAction}>
        <SignOutRow />
      </form>
    </>
  );
}

const SkipLink = () => (
  <a className="hz-skip-link" href="#main">
    رفتن به محتوای اصلی
  </a>
);

const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + '/');

/* ─────────────────────────────── PublicShell ─────────────────────────────── */

/** Bottom tabs (<1024), unchanged from the approved dashboard. */
const PUBLIC_TABS: readonly NavItem[] = [
  { href: '/dashboard', label: 'خانه', icon: 'house' },
  { href: '/requests', label: 'درخواست‌ها', icon: 'fileText' },
  { href: '/notifications', label: 'اعلان‌ها', icon: 'bell' },
  { href: '/profile', label: 'پروفایل', icon: 'user' },
];

const VET_TABS: readonly NavItem[] = [
  { href: '/vet', label: 'صف من', icon: 'tray' },
  { href: '/vet/check-in', label: 'پذیرش', icon: 'qrCode' },
  { href: '/vet/samples', label: 'نمونه‌ها', icon: 'testTube' },
  { href: '/profile', label: 'پروفایل', icon: 'user' },
];

/** Sidebar (≥1024): primary items, then the «حساب من» group (PublicShell anatomy). */
const PUBLIC_SIDEBAR: readonly ShellNavSection[] = [
  {
    items: [
      { href: '/dashboard', label: 'خانه', icon: 'house' },
      { href: '/animals', label: 'حیوان‌های من', icon: 'pawPrint' },
      { href: '/requests', label: 'درخواست‌ها', icon: 'clipboardText' },
      { href: '/payments', label: 'پرداخت‌ها', icon: 'receipt' },
      { href: '/documents', label: 'اسناد', icon: 'fileText' },
      { href: '/notifications', label: 'اعلان‌ها', icon: 'bell' },
      { href: '/profile', label: 'پروفایل', icon: 'user' },
    ],
  },
  {
    label: 'حساب من',
    items: [
      { href: '/account/listings', label: 'آگهی‌های من', icon: 'megaphoneSimple' },
      // SHL-020: «سفارش‌ها» is the shop's orders; animal purchase requests keep their own name.
      { href: '/account/orders', label: 'سفارش‌ها', icon: 'shoppingBag' },
      { href: '/account/purchases', label: 'درخواست‌های خرید', icon: 'chatCircleDots' },
      { href: '/account/mating-finder', label: 'جفت‌یابی', icon: 'heart' },
      { href: '/account/kyc', label: 'احراز هویت', icon: 'identificationCard' },
    ],
  },
];

/** SHL-018: the «اعلان‌ها» item carries the unread count like any queue. */
function withUnread(sections: readonly ShellNavSection[], unread: number): readonly ShellNavSection[] {
  if (unread <= 0) return sections;
  return sections.map((section) => ({
    ...section,
    items: section.items.map((item) => (item.href === '/notifications' ? { ...item, count: unread } : item)),
  }));
}

/** SHL-019: the centre, club and shop the account owns or helps run join «حساب من»; the pages still check access. */
function withSpaces(sections: readonly ShellNavSection[], spaces: { centre: boolean; club: boolean; shop: boolean } | null): readonly ShellNavSection[] {
  const extra: NavItem[] = [
    ...(spaces?.centre ? [{ href: '/account/centres', label: 'مرکز من', icon: 'firstAidKit' as const }] : []),
    ...(spaces?.club ? [{ href: '/account/clubs', label: 'کلاب من', icon: 'usersThree' as const }] : []),
    ...(spaces?.shop ? [{ href: '/account/seller', label: 'فروشگاه من', icon: 'storefront' as const }] : []),
  ];
  if (extra.length === 0) return sections;
  return sections.map((section) => (section.label === 'حساب من' ? { ...section, items: [...section.items, ...extra] } : section));
}

/** SHL-019: a breeder's own spaces — kennel and mating permits — as their own group. */
const BREEDING_SECTION: ShellNavSection = {
  label: 'پرورش',
  items: [
    { href: '/kennels', label: 'کنل', icon: 'house' },
    { href: '/mating', label: 'مجوز جفت‌گیری', icon: 'certificate' },
  ],
};

const VET_SIDEBAR: readonly ShellNavSection[] = [
  {
    items: [
      { href: '/vet', label: 'صف من', icon: 'tray' },
      { href: '/vet/check-in', label: 'پذیرش', icon: 'qrCode' },
      { href: '/vet/samples', label: 'نمونه‌ها', icon: 'testTube' },
      { href: '/notifications', label: 'اعلان‌ها', icon: 'bell' },
      { href: '/profile', label: 'پروفایل', icon: 'user' },
    ],
  },
];

/**
 * Public shell for the user, breeder and trusted vet contexts. `primaryAction`
 * is the view's one primary button, shown in the top bar from 1024px.
 */
export async function PublicShell({
  actor,
  title,
  pathname,
  unreadCount,
  primaryAction,
  header,
  thread,
  children,
}: {
  actor: Actor;
  title: string;
  pathname: string;
  unreadCount?: number;
  /**
   * DS P12 / K17: below 1024 one conversation is the whole screen — its own top
   * bar (back, who, about what), a context strip under it, and no tab bar. From
   * 1024 nothing changes. `header` must then hide itself below 1024.
   */
  thread?: { back: { href: string; label: string }; title: string; sub: string; context?: ReactNode };
  primaryAction?: { href: string; label: string; icon?: IconName };
  /** Replaces the default h1 with the page's own PageHeader. */
  header?: ReactNode;
  children: ReactNode;
}) {
  const vet = actor.context === 'TRUSTED_VET';
  const tabs = vet ? VET_TABS : PUBLIC_TABS;
  const [person, unread, latest, vetWaiting, spaces] = await Promise.all([
    who(actor),
    unreadCount === undefined ? countUnread(db(), actor) : Promise.resolve(unreadCount),
    listForActor(db(), actor, { page: 1, pageSize: 5 }),
    vet ? vetQueueCount(db(), actor) : Promise.resolve(0),
    vet ? Promise.resolve(null) : ownedSpaces(db(), actor),
  ]);
  const bellItems: BellItem[] = latest.items.map((n) => ({
    id: n.id,
    titleFa: n.titleFa,
    bodyFa: n.bodyFa,
    unread: n.readAt === null,
    atIso: n.createdAt.toISOString(),
    whenFa: new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' }).format(n.createdAt),
  }));

  return (
    <>
      <SkipLink />
      <ToastRegion aboveBar />
      <div className="hz-app min-h-dvh">
        <aside className="hz-sidebar hz-sidebar--app" aria-label="ناوبری حساب">
          <div className="hz-sidebar__head">
            <Link href="/dashboard" aria-label="همزیست — پیشخوان">
              <Logo size="header" />
            </Link>
          </div>
          <SidebarNav
            sections={withUnread(
              vet ? VET_SIDEBAR : withSpaces(actor.activeRoles.includes('BREEDER') ? [PUBLIC_SIDEBAR[0]!, BREEDING_SECTION, ...PUBLIC_SIDEBAR.slice(1)] : PUBLIC_SIDEBAR, spaces),
              unread,
            )}
            pathname={pathname}
            dense={false}
            label="ناوبری حساب"
          />
          <AccountPopover variant="sidebar" name={person.name} role={person.roleCity} initial={person.initial} avatarFileId={person.avatarFileId}>
            <AccountItems actor={actor} person={person} idBase="acct" />
          </AccountPopover>
        </aside>

        <div className="hz-main flex min-h-dvh flex-col">
          {thread ? (
            <>
              <header className="hz-topbar hz-hide-lg" data-testid="thread-topbar">
                <Link className="hz-icon-btn" href={thread.back.href} aria-label={thread.back.label}>
                  <Icon name="arrowRight" size="md" mirror />
                </Link>
                <span className="hz-avatar hz-avatar--sm" aria-hidden="true">
                  <Icon name="user" size="sm" />
                </span>
                <div className="hz-topbar__title">
                  <h1 className="hz-topbar__primary">{thread.title}</h1>
                  <span className="hz-topbar__sub">{thread.sub}</span>
                </div>
              </header>
              {thread.context}
            </>
          ) : null}
          <header className={thread ? 'hz-topbar hz-show-lg' : 'hz-topbar'}>
            <Link href="/dashboard" aria-label="همزیست — پیشخوان" className="hz-topbar__logo hz-hide-lg">
              <Logo size="mobile" />
            </Link>
            {vet ? null : (
              <form method="get" action="/records" role="search" className="hz-show-lg hz-topbar__search" data-testid="topbar-search">
                <label htmlFor="topbar-q" className="hz-visually-hidden">
                  جستجو در پرونده‌ها
                </label>
                <span className="hz-input-wrap hz-input-wrap--icon">
                  <span className="hz-input-wrap__icon" aria-hidden="true">
                    <Icon name="magnifyingGlass" size="sm" />
                  </span>
                  <input id="topbar-q" name="q" type="search" dir="auto" className="hz-input hz-input--sm" placeholder="جستجوی حیوان، درخواست یا شناسه" maxLength={80} />
                </span>
              </form>
            )}
            <span className="hz-topbar__spacer" />
            <BellPanel unread={unread} items={bellItems} />
            {primaryAction ? (
              <span className="hz-show-lg">
                <ButtonLink tone="primary" href={primaryAction.href}>
                  {primaryAction.icon ? <Icon name={primaryAction.icon} size="sm" /> : null}
                  {primaryAction.label}
                </ButtonLink>
              </span>
            ) : null}
          </header>

          <main id="main" tabIndex={-1} className="hz-main__inner flex-1 outline-none">
            {/* No page-specific header: the title still gets the DS PageHeader, not a bare h1 (CMPB-089). */}
            {header ?? <PageHeader title={title} />}
            <div className="space-y-xl">{children}</div>
          </main>

          {thread ? null : (
            <nav className="hz-tabbar [.hz-app:has(.hz-action-row--sticky)_&]:max-md:hidden [.hz-app:has(.hz-sticky-bar:not([data-over-tabs]))_&]:max-md:hidden" aria-label={vet ? 'ناوبری دامپزشک' : 'ناوبری اصلی'}>
              {tabs.map((tab) => {
                const active = isCurrent(pathname, tab.href);
                return (
                  <Link key={tab.href} className="hz-tab" href={tab.href} aria-current={active ? 'page' : undefined}>
                    <Icon name={tab.icon} size="md" weight={active ? 'fill' : 'regular'} />
                    <span>{tab.label}</span>
                    {tab.href === '/notifications' && unread > 0 ? (
                      <span className="hz-tab__badge" aria-label={unread.toLocaleString('fa-IR') + ' خوانده‌نشده'}>
                        {unread.toLocaleString('fa-IR')}
                      </span>
                    ) : null}
                    {vet && tab.href === '/vet' && vetWaiting > 0 ? (
                      <span className="hz-tab__badge" aria-label={vetWaiting.toLocaleString('fa-IR') + ' پرونده در صف'}>
                        {vetWaiting.toLocaleString('fa-IR')}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </>
  );
}

/* ──────────────────────────────── OpsShell ───────────────────────────────── */

/** The environment is named by where it lives, not by the role (SHL-004). */
function environmentShort(nav: readonly NavItem[], context: ActorContextName): string {
  return environmentName(nav[0]?.href) ?? CONTEXT_LABEL_FA[context];
}

const SIDEBAR_COOKIE = 'hz-ops-side';

/** The saved sidebar state per environment (SHL-011): rail or full, and the closed groups. */
async function savedSidebar(envKey: string): Promise<{ collapsed: boolean; closed: readonly string[] | null }> {
  try {
    const raw = (await cookies()).get(SIDEBAR_COOKIE + '-' + envKey)?.value;
    if (!raw) return { collapsed: false, closed: null };
    const parsed = JSON.parse(decodeURIComponent(raw)) as { c?: unknown; g?: unknown };
    return {
      collapsed: parsed.c === true,
      closed: Array.isArray(parsed.g) ? parsed.g.filter((value): value is string => typeof value === 'string') : null,
    };
  } catch {
    return { collapsed: false, closed: null };
  }
}

/**
 * ≤7 items: one flat list. 8 or more: an unlabelled home item, then labelled
 * groups in the order they first appear (Shells › OpsShell sidebar).
 */
function sectionsOf(nav: readonly NavItem[]): ShellNavSection[] {
  if (nav.length <= 7) return [{ items: nav }];
  const sections: { label?: string; items: NavItem[] }[] = [];
  for (const item of nav) {
    const label = item.group;
    let section = sections.find((candidate) => candidate.label === label);
    if (!section) sections.push((section = { label, items: [] }));
    section.items.push(item);
  }
  return sections;
}

/**
 * Operational shell — D11. Association, genetics centre, superadmin, content,
 * review and the marketplace roles each get their own environment with its own
 * navigation; it is never reachable by switching a public role.
 */
export async function OpsShell({
  actor,
  title,
  pathname,
  nav,
  children,
  meta,
  actions,
  headingInPage = false,
  subtitle,
}: {
  actor: Actor;
  title: string;
  pathname: string;
  nav: readonly NavItem[];
  children: ReactNode;
  /** PageHeader meta row (counts, oldest age, «به‌روزشده …») — CMPB-088. */
  meta?: ReactNode;
  /** PageHeader actions (secondary sm buttons; never a primary). */
  actions?: ReactNode;
  /**
   * The page renders its own h1 (a decision desk's DeskHead `level={1}`): the
   * shell keeps `title` for the top bar and the trail, and the mobile top bar
   * gets «بازگشت به {queue}» back to `pathname` (SHL-007).
   */
  headingInPage?: boolean;
  /** Second line of the mobile top bar (default: the environment). */
  subtitle?: string;
}) {
  const short = environmentShort(nav, actor.context as ActorContextName);
  const envKey = (nav[0]?.href ?? '/').replace(/[^a-z]/g, '') || 'ops';
  const [person, counted, saved] = await Promise.all([who(actor), withCounts(actor, nav), savedSidebar(envKey)]);
  const env = 'محیط عملیاتی ' + short;
  const sections = sectionsOf(counted);
  const home = nav[0];
  const overdue = counted.filter((item) => item.overdue).length;
  // Trail (SHL-006): the environment's short name → home, the queue this page belongs to, then the page.
  const section = nav.find((item) => item.href === pathname && item.href !== home?.href);
  const trail: { href?: string; label: string }[] = [{ href: home?.href, label: short }];
  if (section) trail.push(headingInPage || section.label !== title ? { href: section.href, label: section.label } : { label: section.label });
  if (!section || headingInPage || section.label !== title) trail.push({ label: title });
  const back = headingInPage && section ? { href: section.href, label: 'بازگشت به ' + section.label } : null;

  return (
    <>
      <SkipLink />
      <ToastRegion />
      <div className={saved.collapsed ? 'hz-app hz-app--ops hz-app--rail min-h-dvh' : 'hz-app hz-app--ops min-h-dvh'}>
        <aside className={saved.collapsed ? 'hz-sidebar hz-sidebar--ops hz-sidebar--collapsed' : 'hz-sidebar hz-sidebar--ops'} aria-label={'ناوبری ' + env}>
          <div className="hz-sidebar__head">
            <Link href={home?.href ?? '/'} aria-label={'همزیست — ' + env}>
              <Logo size="ops" className="hz-ops-logo" />
              <Logo variant="symbol" size="symbol" className="hz-ops-symbol" />
            </Link>
            <p className="hz-sidebar__env">{env}</p>
          </div>
          <SidebarNav
            sections={sections}
            pathname={pathname}
            dense={nav.length >= 8}
            label={env}
            cookie={SIDEBAR_COOKIE + '-' + envKey}
            initialClosed={saved.closed}
          />
          <SidebarCollapse cookie={SIDEBAR_COOKIE + '-' + envKey} initialCollapsed={saved.collapsed} />
        </aside>

        <div className="hz-main flex min-h-dvh flex-col">
          <header className="hz-topbar">
            {back ? (
              <Link className="hz-icon-btn hz-hide-md" href={back.href} aria-label={back.label} data-testid="ops-back">
                <Icon name="arrowRight" size="md" mirror />
              </Link>
            ) : null}
            <div className="hz-topbar__title hz-hide-md" style={back ? { paddingInlineStart: 0 } : undefined}>
              <span className="hz-topbar__primary">{title}</span>
              <span className="hz-topbar__sub">{subtitle ?? env}</span>
            </div>
            <nav className="hz-topbar__crumbs hz-show-md" aria-label="مسیر">
              <ol className="hz-breadcrumbs">
                {trail.map((crumb, index) => (
                  <Fragment key={index}>
                    {index > 0 ? (
                      <li className="hz-breadcrumbs__sep" aria-hidden="true">
                        /
                      </li>
                    ) : null}
                    <li>
                      {index === trail.length - 1 ? (
                        <span aria-current="page">{crumb.label}</span>
                      ) : crumb.href ? (
                        <Link href={crumb.href}>{crumb.label}</Link>
                      ) : (
                        <span>{crumb.label}</span>
                      )}
                    </li>
                  </Fragment>
                ))}
              </ol>
            </nav>
            <span className="hz-show-md">
              <AccountPopover variant="topbar" name={person.name} role={person.role} initial={person.initial} avatarFileId={person.avatarFileId}>
                <AccountItems actor={actor} person={person} environment={home?.href} idBase="acct" />
              </AccountPopover>
            </span>
            <span className="hz-hide-lg">
              <NavDrawer
                label={'ناوبری ' + env}
                pathname={pathname}
                overdue={overdue}
                brand={
                  <>
                    <Logo size="ops" />
                    <p className="hz-sidebar__env">{env}</p>
                  </>
                }
                foot={<AccountItems actor={actor} person={person} environment={home?.href} idBase="acct-drawer" />}
              >
                <SidebarNav sections={sections} pathname={pathname} dense={false} label={env} />
              </NavDrawer>
            </span>
          </header>
          <main id="main" tabIndex={-1} className="hz-main__inner hz-main__inner--ops text-body-sm flex-1 outline-none">
            {headingInPage ? null : (
              <header className="hz-page-header mb-lg">
                <div className="hz-page-header__text">
                  <h1 className="hz-h3">{title}</h1>
                  {meta /* a `.hz-page-header__meta` row, e.g. QueueMeta */}
                </div>
                {actions ? <div className="hz-page-header__actions">{actions}</div> : null}
              </header>
            )}
            <div className="space-y-lg">{children}</div>
          </main>
        </div>
      </div>
    </>
  );
}

/* ──────────────────────────── Environment navigation ──────────────────────── */

/** Association (14): groups from the approved KYC mockup. */
export const ASSOC_NAV: readonly NavItem[] = [
  { href: '/assoc', label: 'صف‌ها', icon: 'tray' },
  { href: '/assoc/kyc', label: 'احراز هویت', icon: 'identificationCard', group: 'هویت و عضویت' },
  { href: '/assoc/members', label: 'عضویت', icon: 'users', group: 'هویت و عضویت' },
  { href: '/assoc/vet-students', label: 'دانشجویان دامپزشکی', icon: 'student', group: 'دامپزشکان' },
  { href: '/assoc/vet-doctors', label: 'کد نظام دامپزشکان', icon: 'identificationBadge', group: 'دامپزشکان' },
  { href: '/assoc/vet-licences', label: 'پروانه فعالیت', icon: 'stamp', group: 'دامپزشکان' },
  { href: '/assoc/vet-review', label: 'میز بررسی دامپزشکان', icon: 'stethoscope', group: 'دامپزشکان' },
  { href: '/assoc/vet-trusted', label: 'دامپزشک معتمد', icon: 'sealCheck', group: 'دامپزشکان' },
  { href: '/assoc/clubs', label: 'کلاب‌ها', icon: 'usersThree', group: 'پرورش' },
  { href: '/assoc/kennels', label: 'کنل', icon: 'house', group: 'پرورش' },
  { href: '/assoc/permits', label: 'مجوز جفت‌گیری', icon: 'certificate', group: 'پرورش' },
  { href: '/assoc/postal', label: 'درخواست‌های پستی', icon: 'package', group: 'اسناد و ارسال' },
  { href: '/assoc/foreign-pedigree', label: 'Export Pedigree', icon: 'treeStructure', group: 'اسناد و ارسال' },
  { href: '/assoc/issuers', label: 'صادرکنندگان', icon: 'buildings', group: 'اسناد و ارسال' },
];

export const GENETICS_NAV: readonly NavItem[] = [
  { href: '/genetics', label: 'داشبورد', icon: 'house' },
  { href: '/genetics/receipts', label: 'فیش‌ها', icon: 'receipt' },
  { href: '/genetics/samples', label: 'نمونه‌ها', icon: 'testTube' },
  { href: '/genetics/results', label: 'نتایج', icon: 'dna' },
  { href: '/genetics/appeals', label: 'اعتراض‌ها', icon: 'flag' },
];

/** Superadmin (12) — grouping is a design decision (DEC-0226). */
export const ADMIN_NAV: readonly NavItem[] = [
  { href: '/admin', label: 'مرور', icon: 'house' },
  { href: '/admin/settings', label: 'تنظیمات', icon: 'gearSix', group: 'پیکربندی' },
  { href: '/admin/packages', label: 'بسته‌های تبلیغاتی', icon: 'megaphoneSimple', group: 'پیکربندی' },
  // Phase 4 mating finder: plans, rules, species and switches (DEC-0218).
  { href: '/admin/mating-finder', label: 'جفت‌یابی', icon: 'heart', group: 'پیکربندی' },
  { href: '/admin/breeds', label: 'نژادها', icon: 'pawPrint', group: 'پیکربندی' },
  { href: '/admin/notifications', label: 'اعلان‌ها و پیامک', icon: 'bell', group: 'پیکربندی' },
  { href: '/admin/vets', label: 'دامپزشکان معتمد', icon: 'firstAidKit', group: 'دامپزشکی و جامعه' },
  { href: '/admin/centres', label: 'مراکز دامپزشکی', icon: 'mapPin', group: 'دامپزشکی و جامعه' },
  { href: '/admin/communities', label: 'انجمن و کلاب', icon: 'usersThree', group: 'دامپزشکی و جامعه' },
  { href: '/admin/roles', label: 'نقش‌های محتوا', icon: 'userGear', group: 'دسترسی و تاریخچه' },
  { href: '/admin/audit', label: 'تاریخچه', icon: 'clockCounterClockwise', group: 'دسترسی و تاریخچه' },
  // The marketplace operations shell (Phase 3, DEC-0204).
  { href: '/market', label: 'بازار و فروشگاه', icon: 'storefront', group: 'دسترسی و تاریخچه' },
];

/** Author environment (P2-D11). */
export const AUTHOR_NAV: readonly NavItem[] = [
  { href: '/author', label: 'نوشته‌های من', icon: 'fileText' },
  { href: '/author/new', label: 'نوشته تازه', icon: 'notePencil' },
];

/** Review operator environment (§8, §10, DEC-0165). */
export const REVIEW_NAV: readonly NavItem[] = [
  { href: '/review/vets', label: 'درخواست‌های دامپزشک', icon: 'stethoscope' },
  { href: '/review/vets/unowned', label: 'پروفایل‌های بدون مالک', icon: 'userPlus' },
  { href: '/review/centres', label: 'مراکز دامپزشکی', icon: 'mapPin' },
  { href: '/review/centres/claims', label: 'Claim مراکز', icon: 'sealCheck' },
  { href: '/review/communities', label: 'انجمن و کلاب', icon: 'usersThree' },
  { href: '/review/suggestions', label: 'پیشنهادهای کاربران', icon: 'chatCenteredText' },
];

/**
 * Marketplace operations environment (Phase 3, DEC-0204), grouped as Shells ›
 * OpsShell sidebar specifies: آگهی و نظارت · فروشندگان · سفارش و مالی · اختلاف و
 * پشتیبانی · جفت‌یابی · پیکربندی.
 *
 * The rail is built from what this actor may actually do, so a moderator is
 * never shown a settings link that would deny. Hiding an entry is presentation;
 * the route table and the capability check are the gate.
 */
export function marketNav(actor: Actor): readonly NavItem[] {
  const items: NavItem[] = [{ href: '/market', label: 'مرور بازار', icon: 'house' }];
  const add = (item: NavItem) => items.push(item);
  const LISTINGS = 'آگهی و نظارت';
  const SELLERS = 'فروشندگان';
  const ORDERS = 'سفارش و مالی';
  const DISPUTES = 'اختلاف و پشتیبانی';
  const FINDER = 'جفت‌یابی';
  const CONFIG = 'پیکربندی';

  if (hasMarketplaceCapability(actor, 'ANIMAL_LISTING_MODERATE')) {
    add({ href: '/market/listings', label: 'گزارش آگهی‌ها', icon: 'flag', group: LISTINGS });
    add({ href: '/market/messages', label: 'گزارش پیام‌ها', icon: 'chatCircleDots', group: LISTINGS });
    add({ href: '/market/trust', label: 'نظرها و پرسش‌ها', icon: 'star', group: LISTINGS });
  }
  if (hasMarketplaceCapability(actor, 'MARKET_OVERVIEW_VIEW')) {
    add({ href: '/market/risk', label: 'نشانه‌های پرخطر', icon: 'warning', group: LISTINGS });
  }
  if (hasMarketplaceCapability(actor, 'SELLER_APPLICATION_REVIEW')) {
    add({ href: '/market/sellers', label: 'پرونده فروشندگان', icon: 'storefront', group: SELLERS });
    add({ href: '/market/catalog', label: 'بررسی کاتالوگ', icon: 'package', group: SELLERS });
  }
  if (hasMarketplaceCapability(actor, 'MARKET_SETTINGS_WRITE')) {
    add({ href: '/market/plans', label: 'پلن فروشندگی', icon: 'ticket', group: SELLERS });
  }
  if (hasMarketplaceCapability(actor, 'ORDER_VIEW')) {
    add({ href: '/market/orders', label: 'سفارش‌های فروشگاه', icon: 'shoppingBag', group: ORDERS });
    add({ href: '/market/returns', label: 'مرجوعی و سیاست آن', icon: 'arrowUUpLeft', group: ORDERS });
  }
  if (hasMarketplaceCapability(actor, 'SETTLEMENT_RUN')) {
    add({ href: '/market/settlement', label: 'تسویه فروشندگان', icon: 'bank', group: ORDERS });
  }
  if (hasMarketplaceCapability(actor, 'REFUND_ISSUE')) {
    add({ href: '/market/refunds', label: 'استرداد بیعانه', icon: 'handCoins', group: ORDERS });
  }
  if (hasMarketplaceCapability(actor, 'MARKET_OVERVIEW_VIEW')) {
    add({ href: '/market/analytics', label: 'گزارش‌ها', icon: 'chartBar', group: ORDERS });
  }
  if (hasMarketplaceCapability(actor, 'ANIMAL_DISPUTE_DECIDE')) {
    add({ href: '/market/disputes', label: 'پرونده‌های اختلاف', icon: 'scales', group: DISPUTES });
    add({ href: '/market/handovers', label: 'تحویل‌های متوقف', icon: 'handshake', group: DISPUTES });
  }
  if (hasMarketplaceCapability(actor, 'ORDER_VIEW')) {
    add({ href: '/market/support', label: 'پشتیبانی', icon: 'lifebuoy', group: DISPUTES });
  }
  // Phase 4 PROMPT-007: the finder's operations, each behind its own capability.
  if (hasFinderCapability(actor, 'FINDER_ANALYTICS_VIEW')) add({ href: '/market/finder', label: 'عملیات جفت‌یابی', icon: 'heart', group: FINDER });
  if (hasFinderCapability(actor, 'FINDER_REPORT_MODERATE')) add({ href: '/market/finder/reports', label: 'گزارش‌های جفت‌یابی', icon: 'flag', group: FINDER });
  if (hasFinderCapability(actor, 'FINDER_FEEDBACK_VIEW')) add({ href: '/market/finder/feedback', label: 'بازخورد محرمانه', icon: 'chatCenteredText', group: FINDER });
  if (hasFinderCapability(actor, 'FINDER_ACCESS_SUSPEND')) add({ href: '/market/finder/sanctions', label: 'تعلیق و محدودیت', icon: 'prohibit', group: FINDER });
  if (hasMarketplaceCapability(actor, 'MARKET_SETTINGS_WRITE') || canReadSettingGroup(actor, 'ANIMAL_MARKET')) {
    add({ href: '/market/settings', label: 'تنظیمات بازار', icon: 'gearSix', group: CONFIG });
  }
  if (hasMarketplaceCapability(actor, 'MARKET_SPECIES_WRITE')) {
    add({ href: '/market/species', label: 'گونه‌های فعال', icon: 'pawPrint', group: CONFIG });
  }
  if (hasMarketplaceCapability(actor, 'MARKET_SETTINGS_WRITE')) {
    add({ href: '/market/commission', label: 'قاعده کارمزد', icon: 'percent', group: CONFIG });
    add({ href: '/market/promotions', label: 'کمپین و تخفیف', icon: 'tag', group: CONFIG });
  }
  return items;
}

/** Content admin environment. */
export const CONTENT_NAV: readonly NavItem[] = [
  { href: '/content', label: 'همه محتوا', icon: 'files' },
  { href: '/content/new', label: 'محتوای تازه', icon: 'notePencil' },
  { href: '/content/reports', label: 'گزارش‌ها', icon: 'flag' },
  { href: '/content/clubs', label: 'گزارش کلاب‌ها', icon: 'flagBanner' },
  { href: '/content/restrictions', label: 'محدودیت ناشر', icon: 'prohibit' },
  { href: '/content/categories', label: 'دسته‌ها', icon: 'folderSimple' },
];
