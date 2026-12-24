'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { clampFocus, objectPosition, type ImageFocus } from '../media/focus.ts';

const FRAMES = [
  { cls: 'hz-media--16x9', ratio: '۱۶:۹', use: 'بنر صفحه و کارت', wide: true },
  { cls: 'hz-media--4x3', ratio: '۴:۳', use: 'عکس حیوان و آگهی', wide: false },
  { cls: 'hz-media--1x1', ratio: '۱:۱', use: 'محصول و فهرست', wide: false },
] as const;

/**
 * DS *ImageUploader* crop editor (`.hz-crop`, CMPA2-032): the whole picture with
 * a focal point to drag or move with the arrow keys (2%, with Shift 10%), and
 * the same picture as every frame will crop it. Image coordinates are physical,
 * so the stage is LTR.
 */
export function ImageCrop({ src, focus, onChange, hintId, testId }: { src: string; focus: ImageFocus; onChange: (focus: ImageFocus) => void; hintId: string; testId?: string }) {
  const [ratio, setRatio] = useState<number | null>(null);
  const place = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onChange({ x: clampFocus(((event.clientX - box.left) / box.width) * 100), y: clampFocus(((event.clientY - box.top) / box.height) * 100) });
  };
  const nudge = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!move) return;
    event.preventDefault();
    onChange({ x: clampFocus(focus.x + move[0]!), y: clampFocus(focus.y + move[1]!) });
  };
  const crop = { objectPosition: objectPosition(focus) };
  return (
    <>
      <div
        className="hz-crop"
        dir="ltr"
        // The stage takes the picture's own shape, so the point is measured on all of it.
        style={ratio === null ? undefined : { aspectRatio: String(ratio), maxWidth: Math.round(360 * ratio) + 'px' }}
        data-testid={testId}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          place(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) place(event);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL, never optimised */}
        <img src={src} alt="پیش‌نمایش تصویر انتخاب‌شده" draggable={false} onLoad={(event) => setRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight || null)} />
        <button
          type="button"
          className="hz-crop__focus"
          aria-label={'نقطه کانونی تصویر، ' + focus.x.toLocaleString('fa-IR') + '٪ از چپ و ' + focus.y.toLocaleString('fa-IR') + '٪ از بالا؛ با کلیدهای جهت جابه‌جا کنید'}
          aria-describedby={hintId}
          style={{ left: focus.x + '%', top: focus.y + '%' }}
          onKeyDown={nudge}
          data-testid={testId ? testId + '-focus' : undefined}
        />
      </div>
      <p className="hz-crop__hint" id={hintId}>
        نقطه کانونی را روی سوژه بگذارید یا بکشید؛ همه قاب‌ها دور همین نقطه بریده می‌شوند.
      </p>
      <div className="hz-crop-frames w-full max-w-[360px]" role="group" aria-label="پیش‌نمایش برش">
        {FRAMES.map((frame) => (
          <figure key={frame.cls} className={frame.wide ? 'hz-crop-frame col-span-2' : 'hz-crop-frame'}>
            <div className={'hz-media ' + frame.cls}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" style={crop} />
            </div>
            <figcaption className="hz-crop-frame__caption">
              <b>{frame.ratio}</b>
              {frame.use}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
