'use client';

import { useState } from 'react';
import { RecordImageFrame, type RecordImageVariant } from './record-image-frame.tsx';

const fa = (n: number) => n.toLocaleString('fa-IR');

/**
 * Listing / product gallery (K6, K7, KPUB-030): the chosen photo large, a strip
 * of thumbnails under it; a thumbnail is a button that shows its photo
 * (`aria-pressed`), named «تصویر ۲ از ۵». One photo: no strip.
 */
export function Gallery({
  images,
  variant,
  frameClassName = '',
  testId,
}: {
  images: ReadonlyArray<{ readonly fileId: string; readonly altFa: string | null }>;
  variant: RecordImageVariant;
  frameClassName?: string;
  testId?: string;
}) {
  const [at, setAt] = useState(0);
  const current = images[at] ?? images[0];
  if (!current) return null;
  return (
    <div className="space-y-sm" data-testid={testId}>
      <RecordImageFrame fileId={current.fileId} altFa={current.altFa} variant={variant} priority className={frameClassName} />
      {images.length > 1 ? (
        <ul className="flex gap-sm overflow-x-auto" aria-label="تصویرهای دیگر">
          {images.map((image, index) => (
            <li key={index + image.fileId} className="shrink-0">
              <button
                type="button"
                className={'block rounded-md ' + (index === at ? 'outline outline-2 outline-offset-2 outline-border-brand' : '')}
                aria-pressed={index === at}
                aria-label={'تصویر ' + fa(index + 1) + ' از ' + fa(images.length)}
                onClick={() => setAt(index)}
              >
                <RecordImageFrame fileId={image.fileId} altFa={image.altFa} variant="thumb-lg" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
