'use client';

import { useState } from 'react';

/**
 * The photo inside a RecordImage frame. If it fails to load it is replaced by
 * the same designed empty state as a missing image — never a broken-image icon
 * (DS RecordImage › missing / failed to load, FND-027).
 */
export function RecordImageImg({
  src,
  alt,
  small,
  priority,
  width,
  height,
}: {
  src: string;
  alt: string;
  small: boolean;
  priority: boolean;
  width: number;
  height: number;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="hz-media__empty" data-testid="record-image-failed">
        <img src="/brand/logo/symbol.svg" alt="" />
        <span className={small ? 'hz-visually-hidden' : 'hz-media__alt'}>{alt || 'تصویر بارگذاری نشد'}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      width={width}
      height={height}
      onError={() => setFailed(true)}
      data-testid="record-image"
    />
  );
}
