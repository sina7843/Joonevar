import { Alert } from './alert.tsx';
import { Icon } from './icon.tsx';
import { mapEmbedUrl, mapState } from '../geo/model.ts';

/**
 * The map slot — Requirements-Phase-2 §19, §20 (PROMPT-015).
 *
 * Nothing is drawn unless three things are true at once: the owner published
 * this place, the superadmin recorded a map embed template, and coordinates
 * exist. A place that is not public renders nothing at all — not an empty box,
 * not a note — so a private address never becomes a URL.
 *
 * The provider's address format is never guessed: it comes from the managed
 * template, exactly as the operator recorded it (DEC-0175).
 */
export function PlaceMap({
  nameFa,
  isPublic,
  latitude,
  longitude,
  template,
  apiKey,
  testId,
}: {
  nameFa: string;
  isPublic: boolean;
  latitude: number | null;
  longitude: number | null;
  template: string | null;
  apiKey: string | null;
  testId: string;
}) {
  const state = mapState({ providerConfigured: (template ?? '').trim() !== '', isPublic, latitude, longitude });
  if (state === 'NOT_PUBLIC' || latitude === null || longitude === null) return null;

  /*
   * PlaceMap › States: a public page without a position or a provider shows the
   * text address alone — no frame, no note. The point itself still opens in the
   * visitor's own map application; `geo:` names no provider, and only phones
   * have a handler for it.
   */
  const open = (
    <a className="hz-link hz-link--standalone hz-hide-md" href={'geo:' + latitude + ',' + longitude + '?q=' + latitude + ',' + longitude} data-testid={testId + '-open'}>
      باز کردن در برنامه نقشه
      <Icon name="arrowSquareOut" size="xs" mirror />
    </a>
  );
  if (state !== 'VISIBLE') return open;

  const src = mapEmbedUrl(template!, { latitude, longitude, apiKey });
  if (src === null) {
    return (
      <div className="mt-xs" data-testid={testId + '-invalid'}>
        <Alert tone="warning" title="الگوی نشانی نقشه معتبر نیست">
          الگوی ثبت‌شده باید با https شروع شود و جای‌گذارهای مختصات را داشته باشد.
        </Alert>
      </div>
    );
  }

  return (
    <div className="mt-sm space-y-xs" data-testid={testId}>
      <div className="hz-map hz-map--wide">
      <iframe
        src={src}
        title={'نقشه ' + nameFa}
        loading="lazy"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin"
        className="block h-full w-full border-0"
      />
      </div>
      {open}
      <p className="text-caption text-text-secondary">
        نقشه فقط محل اعلام‌شده را نشان می‌دهد؛ نشانی دقیق و موقعیت غیرعمومی منتشر نمی‌شود.
      </p>
    </div>
  );
}
