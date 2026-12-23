import Link from 'next/link';
import { UnsetValue } from './unset.tsx';
import type { ReactNode } from 'react';
import { ButtonLink } from './button.tsx';
import { ActionOwner, Identifier, StatusBadge, type ActionOwnerKind, type StatusTone } from './status.tsx';
import type { LockDetail } from '../domain/errors.ts';
import { countdownText } from '../domain/countdown.ts';
import { Icon } from './icon.tsx';
import type { IconName } from './icon-paths.ts';

/**
 * Card — DS *Card* (`.hz-card`): white, 1px `border-default`, radius 20, no
 * shadow. `feature` (cream) is for SiteShell landing pages only.
 */
export type CardVariant = 'default' | 'compact' | 'flush' | 'subtle' | 'feature';

export function Card({
  children,
  className = '',
  variant = 'default',
  as: Tag = 'section',
  id,
  href,
  testId,
}: {
  children: ReactNode;
  className?: string;
  variant?: CardVariant;
  as?: 'section' | 'article' | 'div';
  /** Target of an in-page link. */
  id?: string;
  /** The interactive card: the whole card is this one link, so it holds no other control. */
  href?: string;
  testId?: string;
}) {
  const classes = ['hz-card', variant === 'default' ? '' : 'hz-card--' + variant, href ? 'hz-card--interactive' : '', className].filter(Boolean).join(' ');
  if (href)
    return (
      <Link id={id} href={href} className={classes} data-testid={testId}>
        {children}
      </Link>
    );
  return (
    <Tag id={id} className={classes} data-testid={testId}>
      {children}
    </Tag>
  );
}

/** The padded part of a `flush` card (`.hz-card__section`). */
export function CardSection({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={('hz-card__section ' + className).trim()}>{children}</div>;
}

/** The last row of a card, above its own hairline (`.hz-card__footer`). */
export function CardFooter({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={('hz-card__footer ' + className).trim()}>{children}</div>;
}

/**
 * A status-dictionary key, or — only for a value the dictionary has no key for
 * (GAPS #4) — an explicit tone and label.
 */
const UPDATED_FA = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', day: 'numeric', month: 'long', year: 'numeric' });

export type CardStatus = string | { tone: StatusTone; label: string };

function CardStatusBadge({ status }: { status: CardStatus }) {
  return typeof status === 'string' ? <StatusBadge status={status} /> : <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
}

export function CardHeader({
  title,
  subtitle,
  badge,
  action,
  level = 3,
}: {
  title: string;
  subtitle?: ReactNode;
  badge?: CardStatus;
  action?: ReactNode;
  /** The heading level follows the page outline, not the size. */
  level?: 2 | 3 | 4;
}) {
  const Title = ('h' + level) as 'h2' | 'h3' | 'h4';
  return (
    <div className="hz-card__header">
      <div className="min-w-0">
        <Title className="hz-card__title">{title}</Title>
        {subtitle ? <div className="mt-2xs text-caption text-text-secondary">{subtitle}</div> : null}
      </div>
      {badge ? <CardStatusBadge status={badge} /> : null}
      {action ?? null}
    </div>
  );
}

/**
 * Animal row — DS *AnimalCard* (`.hz-animal`): thumbnail, name, species and
 * breed, the identifier once issued, and the state as a badge. The whole row
 * is the link (§23.2: the Pet ID exists only once a sheet is issued). `status`
 * is a dictionary key; REGISTERED shows no badge — the Pet ID says it (CMPA1-018).
 */
export function AnimalCard({
  name,
  speciesBreed,
  petId,
  status,
  href,
  imageFileId = null,
  imageAltFa = null,
  imageSrc = null,
}: {
  name: string;
  speciesBreed: string;
  petId: string | null;
  status?: string;
  href: string;
  imageFileId?: string | null;
  imageAltFa?: string | null;
  /** A private photo's own address (`/api/files/…`), used instead of public media. */
  imageSrc?: string | null;
}) {
  return (
    <Link href={href} className="hz-animal">
      <div className="hz-media hz-media--thumb-lg">
        {imageSrc || imageFileId ? (
          <img src={imageSrc ?? '/media/' + imageFileId} alt={imageAltFa ?? ''} loading="lazy" width={64} height={64} />
        ) : (
          <div className="hz-media__empty">
            <img src="/brand/logo/symbol.svg" alt="" />
          </div>
        )}
      </div>
      <div className="hz-animal__body">
        <span className="hz-animal__name">{name}</span>
        <span className="hz-animal__meta">{speciesBreed}</span>
        <span className="hz-animal__meta">
          {petId ? <Identifier label="شناسه:" value={petId} /> : 'شناسه: —'}
        </span>
      </div>
      <div className="hz-animal__end">{status ? <StatusBadge status={status} /> : null}</div>
      <Icon name="caretRight" size="sm" mirror />
    </Link>
  );
}

/**
 * Active request — DS *RequestCard* (`.hz-request`): title, case code, subject,
 * deadline or last change, status, the reviewer's note while a correction is
 * asked for, the owner of the next action (with the amount to pay), and a
 * «پیگیری» link back to the same case (§8). A passed deadline is its own line;
 * the status stays what the dictionary says (CMPB-120).
 */
export function RequestCard({
  title,
  requestCode,
  subject,
  status,
  badge,
  owner,
  deadline,
  updatedAt,
  note,
  amountToman,
  resumeHref,
}: {
  title: string;
  requestCode?: string | null;
  /** «حیوان: تارا» or «رعد × لونا». */
  subject: string;
  status?: CardStatus;
  /** A ready badge, where the dictionary has no key for the status. */
  badge?: ReactNode;
  owner: ActionOwnerKind;
  deadline?: Date | null;
  updatedAt?: Date;
  note?: string | null;
  amountToman?: bigint | null;
  resumeHref: string;
}) {
  const left = deadline ? countdownText(deadline) : null;
  return (
    <article className="hz-request">
      <div className="hz-request__head">
        <div className="min-w-0">
          <h3 className="hz-request__title">{title}</h3>
          <div className="hz-request__meta">
            {requestCode ? (
              <bdi className="hz-id" dir="ltr" data-testid="identifier">
                {requestCode}
              </bdi>
            ) : null}
            <span>{subject}</span>
            {left ? (
              left.tone === 'over' ? (
                <span className="hz-age hz-age--overdue">
                  <Icon name="warning" size="xs" />
                  {left.date.replace('مهلت ', 'مهلت: ') + '، ' + left.value}
                </span>
              ) : (
                <span className="inline-flex items-center gap-2xs">
                  <Icon name="calendarBlank" size="xs" />
                  {'مهلت: ' + left.date + '، ' + left.value}
                </span>
              )
            ) : updatedAt ? (
              <span>{'به‌روزرسانی: ' + UPDATED_FA.format(updatedAt)}</span>
            ) : null}
          </div>
        </div>
        {badge ?? (status ? <CardStatusBadge status={status} /> : null)}
      </div>
      {note ? <p className="hz-request__note">{note}</p> : null}
      <div className="hz-request__foot">
        <ActionOwner owner={owner} extra={amountToman ? 'مبلغ: ' + amountToman.toLocaleString('fa-IR') + ' تومان' : undefined} />
        <ButtonLink tone="secondary" href={resumeHref} aria-label={'پیگیری ' + title + '، ' + (requestCode ? 'کد ' + requestCode : subject)}>
          پیگیری
          <Icon name="arrowRight" size="sm" mirror />
        </ButtonLink>
      </div>
    </article>
  );
}

/**
 * A locked service — DS *LockedServiceCard* (`.hz-locked`): what is locked ·
 * why · what unlocks it (§5). It takes a `LockDetail`, so a lock can never be a
 * bare disabled button with nothing to act on.
 */
export function LockedServiceCard({
  serviceLabel,
  lock,
  icon,
  price,
  actionable = true,
}: {
  serviceLabel: string;
  lock: LockDetail;
  icon?: IconName;
  /** The managed fee once unlocked: formatted, `null` = «تعیین‌نشده», omitted = no fee row. */
  price?: string | null;
  /** False when nothing the viewer can do unlocks it (someone else acts): no button (CMPA2-039). */
  actionable?: boolean;
}) {
  // Not interactive as a whole, so no aria-disabled on the card; only its button acts.
  return (
    <article className="hz-locked">
      <h3 className="hz-locked__title">
        <Icon name={icon ?? 'lockSimple'} size="sm" />
        {serviceLabel}
      </h3>
      <p className="hz-locked__why">
        {lock.reason} <b>{lock.nextPrerequisite}</b>
      </p>
      {price !== undefined ? (
        <p className="hz-locked__why">
          {'تعرفه: '}
          {price === null ? <UnsetValue /> : price}
        </p>
      ) : null}
      {actionable ? (
        <ButtonLink tone="secondary" size="sm" href={lock.cta.href} className="hz-locked__unlock">
          {lock.cta.label}
        </ButtonLink>
      ) : null}
    </article>
  );
}

/** An available service entry point — DS *ServiceCard*: the whole card is the link. */
export function ServiceCard({
  label,
  description,
  href,
  icon,
  price,
  heading = 'h3',
  testId,
}: {
  label: string;
  description: string;
  href: string;
  /** Kept for callers; the DS ServiceCard title has no leading icon (CMPB-068). */
  icon?: IconName;
  /** Formatted fee from the managed fee table; `null` shows «تعیین‌نشده». */
  price?: string | null;
  /** The title's level follows the page: h2 when the cards are the page's own sections. */
  heading?: 'h2' | 'h3';
  testId?: string;
}) {
  void icon;
  const Title = heading;
  return (
    <Card href={href} className="hz-service-card h-full" testId={testId}>
      <div className="hz-service">
        <Title className="hz-service__title">
          {label}
          <Icon name="arrowRight" size="sm" mirror />
        </Title>
        <p className="hz-service__desc">{description}</p>
      </div>
      {price !== undefined ? (
        <CardFooter>
          <span className={price === null ? 'hz-service__price hz-service__price--unset' : 'hz-service__price'}>
            {price ?? 'تعیین‌نشده'}
          </span>
          {/* An unset tariff says what it means (CMPB-067). */}
          {price === null ? <span className="hz-caption">تا ثبت تعرفه، پرداخت این خدمت باز نمی‌شود.</span> : null}
        </CardFooter>
      ) : null}
    </Card>
  );
}
