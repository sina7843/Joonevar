import type { ReactNode } from 'react';
import { ButtonLink } from './button.tsx';
import type { IconName } from './icon-paths.ts';

interface CtaAction {
  readonly href: string;
  readonly label: string;
  readonly icon?: IconName;
}

/**
 * DS *CtaBand* (P01 row 11, CMPA1-057): a heading, one line and two actions
 * (primary at the start, secondary after it). With `media` it is `--media`: the
 * photo first on phones, 5/12 at the end on desktop; without it the plain band.
 * The defaults are the site's own call to action («ثبت حیوان»).
 */
export function CtaBand({
  id = 'cta-title',
  title = 'هویت حیوانت را ثبت کن',
  body = 'ثبت در شش مرحله؛ هر مرحله ذخیره می‌شود و بعداً ادامه می‌دهید.',
  primary = { href: '/animals/new', label: 'ثبت حیوان', icon: 'plus' },
  secondary = { href: '/verify', label: 'استعلام اصالت سند', icon: 'shieldCheck' },
  media,
}: {
  id?: string;
  title?: string;
  body?: ReactNode;
  primary?: CtaAction;
  secondary?: CtaAction | null;
  media?: { src: string; altFa: string };
}) {
  const content = (
    <>
      <h2 className="hz-cta__title" id={id}>
        {title}
      </h2>
      <p className="hz-cta__body">{body}</p>
    </>
  );
  const actions = (
    <div className="hz-cta__actions">
      <ButtonLink href={primary.href} size="lg" iconStart={primary.icon}>
        {primary.label}
      </ButtonLink>
      {secondary ? (
        <ButtonLink tone="secondary" size="lg" href={secondary.href} iconStart={secondary.icon}>
          {secondary.label}
        </ButtonLink>
      ) : null}
    </div>
  );
  if (media) {
    return (
      <section className="hz-cta hz-cta--media" aria-labelledby={id} data-testid="cta-band">
        <figure className="hz-cta__media">
          {/* eslint-disable-next-line @next/next/no-img-element -- a manifest photo, already sized */}
          <img src={media.src} alt={media.altFa} loading="lazy" decoding="async" width={960} height={540} />
        </figure>
        <div className="hz-cta__content">
          {content}
          {actions}
        </div>
      </section>
    );
  }
  return (
    <section className="hz-cta" aria-labelledby={id} data-testid="cta-band">
      <div className="hz-cta__text">{content}</div>
      {actions}
    </section>
  );
}
