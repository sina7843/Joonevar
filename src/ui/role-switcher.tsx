import Link from 'next/link';
import { switchableContexts, type AccountRoleName, type ActorContextName } from '../authz/actor.ts';
import { accessForRoute } from '../authz/routes.ts';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';

/** The operational environments (D11): one address each, named as the OpsShell sidebar names them. */
const ENVIRONMENTS: ReadonlyArray<{ readonly href: string; readonly name: string; readonly icon: IconName }> = [
  { href: '/assoc', name: 'انجمن', icon: 'buildings' },
  { href: '/genetics', name: 'مرکز ژنتیک', icon: 'dna' },
  { href: '/admin', name: 'مدیریت سامانه', icon: 'gearSix' },
  { href: '/author', name: 'نویسندگی', icon: 'pencilSimple' },
  { href: '/content', name: 'محتوا', icon: 'fileText' },
  { href: '/review/vets', name: 'بررسی', icon: 'magnifyingGlass' },
  { href: '/market', name: 'بازار', icon: 'storefront' },
];

export const environmentName = (href: string | undefined): string | undefined =>
  ENVIRONMENTS.find((environment) => environment.href === href)?.name;

const LABEL: Record<ActorContextName, string> = {
  USER: 'کاربر',
  BREEDER: 'پرورش‌دهنده',
  TRUSTED_VET: 'دامپزشک معتمد',
  ASSOCIATION_OPERATOR: 'اپراتور انجمن',
  GENETICS_OPERATOR: 'اپراتور مرکز ژنتیک',
  SUPERADMIN: 'سوپرادمین',
  AUTHOR: 'نویسنده',
  CONTENT_ADMIN: 'ادمین محتوا',
  REVIEW_OPERATOR: 'اپراتور بررسی',
  // Phase 3 marketplace operations (DEC-0204). Present here only so the
  // operational header can name the environment; they are never switchable.
  MARKETPLACE_ADMIN: 'مدیر بازار',
  LISTING_MODERATOR: 'ناظر آگهی',
  SELLER_REVIEWER: 'بررسی‌کننده فروشنده',
  FINANCE_OPERATOR: 'اپراتور مالی',
  DISPUTE_REVIEWER: 'داور اختلاف',
  SUPPORT_AGENT: 'پشتیبانی',
};

/** The environments this account's active roles open, by the same table the server checks. */
function environmentsOf(activeRoles: readonly AccountRoleName[]) {
  return ENVIRONMENTS.flatMap((environment) => {
    const access = accessForRoute(environment.href);
    const roles = access === 'PUBLIC' ? [] : access.filter((role) => activeRoles.includes(role as AccountRoleName));
    return roles.length > 0 ? [{ ...environment, rolesFa: roles.map((role) => LABEL[role]).join('، ') }] : [];
  });
}

const MODES: Partial<Record<ActorContextName, { readonly icon: IconName; readonly hint: string; readonly home: string }>> = {
  USER: { icon: 'user', hint: 'پیشخوان، حیوان‌ها و درخواست‌های شما', home: '/dashboard' },
  BREEDER: { icon: 'pawPrint', hint: 'کنل و مجوز جفت‌گیری', home: '/dashboard' },
  TRUSTED_VET: { icon: 'stethoscope', hint: 'صف مراجعه و نمونه‌ها', home: '/vet' },
};

/** Fewer than two destinations is not a choice, so nothing is offered. */
export const hasRoleChoice = (activeRoles: readonly AccountRoleName[]): boolean =>
  switchableContexts(activeRoles).length + environmentsOf(activeRoles).length > 1;

/**
 * DS *RoleSwitcher* in a menu — two labelled groups (D10, D11).
 *
 * «حساب شخصی» is the public role switch: exactly the public contexts the
 * account holds. It posts to the server, which re-checks the role first.
 * «محیط‌های عملیاتی» is not a role switch: plain links to separate shells,
 * each of which checks the role on its own address.
 */
export function RoleSwitcher({
  activeRoles,
  active,
  environment,
  idBase,
}: {
  activeRoles: readonly AccountRoleName[];
  active: ActorContextName;
  /** Home address of the operational shell being shown, when there is one. */
  environment?: string;
  /** Keeps the group label ids unique when two copies are on the page. */
  idBase: string;
}) {
  if (!hasRoleChoice(activeRoles)) return null;
  const environments = environmentsOf(activeRoles);

  return (
    <>
      <p className="hz-menu__group-label" id={idBase + '-personal'}>
        حساب شخصی
      </p>
      <ul className="hz-menu__list" aria-labelledby={idBase + '-personal'} data-testid="role-switcher">
        {switchableContexts(activeRoles).map((context) => {
          const mode = MODES[context]!;
          return (
            <li key={context}>
              <form action="/api/context" method="post">
                <input type="hidden" name="context" value={context} />
                <input type="hidden" name="returnTo" value={mode.home} />
                <button type="submit" className="hz-menu__action" data-context={context} aria-current={context === active ? 'true' : undefined}>
                  <Icon name={mode.icon} size="sm" />
                  <span className="hz-menu__action-label">
                    {LABEL[context]}
                    <span className="hz-menu__hint">{mode.hint}</span>
                  </span>
                  <span className="hz-menu__check">
                    <Icon name="check" size="sm" />
                  </span>
                </button>
              </form>
            </li>
          );
        })}
      </ul>
      {environments.length > 0 ? (
        <>
          <p className="hz-menu__group-label" id={idBase + '-ops'}>
            محیط‌های عملیاتی
          </p>
          <ul className="hz-menu__list" aria-labelledby={idBase + '-ops'} data-testid="ops-environments">
            {environments.map((item) => (
              <li key={item.href}>
                {/* No prefetch: entering an environment is recorded on the session. */}
                <Link className="hz-menu__action" href={item.href} prefetch={false} aria-current={item.href === environment ? 'true' : undefined}>
                  <Icon name={item.icon} size="sm" />
                  <span className="hz-menu__action-label">
                    {'محیط عملیاتی ' + item.name}
                    <span className="hz-menu__hint" title={item.rolesFa}>
                      {item.rolesFa}
                    </span>
                  </span>
                  <span className="hz-menu__check">
                    <Icon name="check" size="sm" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

export const CONTEXT_LABEL_FA = LABEL;
