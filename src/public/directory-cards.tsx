import Link from 'next/link';
import { Icon } from '../ui/icon.tsx';
import { RecordImage } from '../ui/record-image.tsx';
import { StatusBadge, TrustedMark } from '../ui/status.tsx';
import type { VetCard as VetCardData } from '../vets/directory.ts';
import type { CentreCard as CentreCardData } from '../centres/service.ts';
import { Card, CardSection } from '../ui/card.tsx';

const fa = (value: number): string => value.toLocaleString('fa-IR');

/**
 * DS *VetCard* (`.hz-vet`), the one card for the directory and the home page
 * (CMPB-071): avatar, name with the «معتمد» mark, headline, «تخصص: …» (or «—»),
 * «شهر، کلینیک», and «کد نظام» only when the vet consented (CMPB-069, KPUB-024).
 * A live package adds its own «تبلیغ» label and nothing else.
 */
export function VetCard({ vet, testId }: { vet: VetCardData; testId?: string }) {
  const place = [vet.placesFa.join('، '), vet.clinicFa].filter(Boolean).join('، ');
  return (
    <Card href={'/veterinarians/' + vet.slug} className="block h-full" testId={testId}>
      <div className="hz-vet">
        <RecordImage variant="avatar" fileId={vet.imageFileId} altFa={vet.imageAltFa} />
        <div className="hz-vet__body">
          <h3 className="hz-vet__name">
            {vet.nameFa}
            {vet.trusted ? <TrustedMark /> : null}
          </h3>
          {vet.headlineFa ? <span className="hz-vet__meta">{vet.headlineFa}</span> : null}
          <span className="hz-vet__meta">{'تخصص: ' + (vet.specialtiesFa.length > 0 ? vet.specialtiesFa.join('، ') : '—')}</span>
          {place ? (
            <span className="hz-vet__meta hz-meta__item">
              <Icon name="mapPin" size="xs" />
              {place}
            </span>
          ) : null}
          {vet.councilCode ? (
            <span className="hz-vet__meta">
              {'کد نظام: '}
              <bdi className="hz-id" dir="ltr">
                {vet.councilCode}
              </bdi>
            </span>
          ) : null}
          {vet.promoted ? (
            <span className="mt-xs flex flex-wrap gap-xs" data-testid={'promoted-' + vet.slug}>
              <StatusBadge tone="info" size="sm">
                تبلیغ
              </StatusBadge>
            </span>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

/**
 * DS *CenterCard* (`.hz-centre`, CMPA1-045): 16:9 photo, type, name, city,
 * announced hours («شبانه‌روزی», one line per run of days, or «ساعت کار: —»), up
 * to three service tags (+ «N خدمت دیگر»), facilities and the licence foot. One
 * card for /centers and the home page.
 */
export function CentreCard({ centre, testId }: { centre: CentreCardData; testId?: string }) {
  const shown = centre.servicesFa.slice(0, 3);
  const more = centre.servicesFa.length - shown.length;
  return (
    <Card href={'/centers/' + centre.slug} variant="flush" className="hz-centre h-full" testId={testId}>
      <RecordImage variant="banner" fileId={centre.imageFileId} altFa={centre.imageAltFa} />
      <CardSection className="hz-centre__body">
        <span className="hz-centre__type">{centre.typeFa}</span>
        <h3 className="hz-centre__name">{centre.nameFa}</h3>
        {centre.placesFa.length > 0 ? (
          <span className="hz-entity__line">
            <Icon name="mapPin" size="xs" />
            {centre.placesFa.join('، ')}
          </span>
        ) : null}
        <span className="hz-entity__line">
          <Icon name="clock" size="xs" />
          <span className="hz-centre__hours">
            {centre.open24h ? (
              <span>شبانه‌روزی</span>
            ) : centre.hoursFa.length > 0 ? (
              centre.hoursFa.map((line) => <span key={line.daysFa}>{line.daysFa + ' ' + line.hoursFa}</span>)
            ) : (
              <span>ساعت کار: —</span>
            )}
          </span>
        </span>
        {shown.length > 0 ? (
          <ul className="hz-tag-list" aria-label="خدمات">
            {shown.map((service) => (
              <li key={service} className="hz-tag hz-tag--neutral">
                {service}
              </li>
            ))}
            {more > 0 ? <li className="hz-tag hz-tag--neutral">{fa(more) + ' خدمت دیگر'}</li> : null}
          </ul>
        ) : null}
        {centre.facilitiesFa.length > 0 ? <p className="hz-centre__facilities">{'امکانات: ' + centre.facilitiesFa.join('، ')}</p> : null}
        {/* Ownership and a live package have their own labels. */}
        {centre.promoted || !centre.owned || centre.serves ? (
          <span className="flex flex-wrap gap-xs">
            {centre.promoted ? (
              <span data-testid={'promoted-' + centre.slug}>
                <StatusBadge tone="info" size="sm">
                  تبلیغ
                </StatusBadge>
              </span>
            ) : null}
            {centre.owned ? null : (
              // GAPS #4: no dictionary key for UNOWNED (ownership axis)
              <StatusBadge tone="warning" size="sm">
                بدون مالک
              </StatusBadge>
            )}
            {centre.serves ? <span className="hz-tag hz-tag--neutral">همکار خدمات همزیست</span> : null}
          </span>
        ) : null}
      </CardSection>
      <CardSection className="hz-centre__foot">
        پروانه فعالیت
        <StatusBadge status={centre.verified ? 'VALID' : 'NONE'} size="sm" />
      </CardSection>
    </Card>
  );
}
