/**
 * The image of a record — DS *RecordImage* (`.hz-media`). This is the frame
 * itself, for client components; server code uses `RecordImage`, which also
 * reads the stored focal point.
 *
 * The address is `/media/<file id>`, or the authorised `/api/files/<file id>`
 * for a private photo shown to its own account (`isPrivate`, CMPB-073). The alternative text comes from the
 * record and is never invented here, and the frame reserves its ratio so the
 * text below does not jump (PROMPT-018). A record without an image shows the
 * system's designed placeholder (symbol at 40% + the Persian alt text), never an
 * empty grey box (DS rule 4).
 */
import type { ReactNode } from 'react';
import type { ImageFocus } from '../media/focus.ts';
import { RecordImageImg } from './record-image-img.tsx';

export type RecordImageVariant = 'banner' | '4x3' | '3x2' | '1x1' | 'thumb' | 'thumb-lg' | 'avatar';

const FRAME: Record<RecordImageVariant, { cls: string; width: number; height: number }> = {
  banner: { cls: 'hz-media--16x9', width: 1200, height: 675 },
  '4x3': { cls: 'hz-media--4x3', width: 800, height: 600 },
  '3x2': { cls: 'hz-media--3x2', width: 900, height: 600 },
  '1x1': { cls: 'hz-media--1x1', width: 600, height: 600 },
  thumb: { cls: 'hz-media--thumb', width: 56, height: 56 },
  'thumb-lg': { cls: 'hz-media--thumb-lg', width: 64, height: 64 },
  avatar: { cls: 'hz-media--avatar', width: 56, height: 56 },
};

export function RecordImageFrame({
  fileId,
  altFa,
  priority = false,
  isPrivate = false,
  focus = null,
  variant = 'banner',
  className = '',
  children,
}: {
  fileId: string | null;
  altFa: string | null;
  /** The one image above the fold on a page loads eagerly; every other waits. */
  priority?: boolean;
  /** An owner's own photo: read through `/api/files`, which checks who asks. */
  isPrivate?: boolean;
  /** Where the subject sits; null keeps the design's 50% 40% (CMPA2-032). */
  focus?: ImageFocus | null;
  variant?: RecordImageVariant;
  className?: string;
  /** Overlays inside the frame — only the DS tag pill (`.hz-tag--on-media`) may sit on a photo. */
  children?: ReactNode;
}) {
  const frame = FRAME[variant];
  const small = variant === 'thumb' || variant === 'thumb-lg' || variant === 'avatar';
  return (
    <div className={['hz-media', frame.cls, className].join(' ').trim()}>
      {fileId === null ? (
        <div className="hz-media__empty" data-testid="record-image-empty">
          <img src="/brand/logo/symbol.svg" alt="" />
          {/* A small frame has no room for the text, but a screen reader still hears it (CMPB-072). */}
          <span className={small ? 'hz-visually-hidden' : 'hz-media__alt'}>{altFa ?? 'تصویر ثبت نشده'}</span>
        </div>
      ) : (
        <RecordImageImg
          src={(isPrivate ? '/api/files/' : '/media/') + fileId}
          alt={altFa ?? ''}
          small={small}
          priority={priority}
          focus={focus}
          width={frame.width}
          height={frame.height}
        />
      )}
      {children}
    </div>
  );
}
