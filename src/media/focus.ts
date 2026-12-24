/** Focal point of a picture: percent from its left and top edge (DS ImageUploader, CMPA2-032). */
export interface ImageFocus {
  readonly x: number;
  readonly y: number;
}

/** The design's crop when nobody chose a point (`.hz-media img`). */
export const DEFAULT_FOCUS: ImageFocus = { x: 50, y: 40 };

export const clampFocus = (value: number): number => Math.min(100, Math.max(0, Math.round(value)));

/*
 * ponytail: `object-position` lines the point up with the same percentage of
 * the frame, not with its centre. Exact centring needs the image's own size,
 * which is not stored; the uploader previews with this same rule, so what is
 * shown there is what every page shows.
 */
export const objectPosition = (focus: ImageFocus): string => focus.x + '% ' + focus.y + '%';

/** The point an ImageField sent with its file, or null when it sent none or something unusable. */
export function focusFrom(form: FormData, name: string): ImageFocus | null {
  const read = (axis: 'X' | 'Y'): number | null => {
    const raw = form.get(name + 'Focus' + axis);
    if (typeof raw !== 'string' || !/^\d{1,3}$/.test(raw)) return null;
    return Number(raw) <= 100 ? Number(raw) : null;
  };
  const x = read('X');
  const y = read('Y');
  return x === null || y === null ? null : { x, y };
}
