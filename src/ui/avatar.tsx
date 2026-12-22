/**
 * DS *Avatar* (`.hz-avatar`): the holder's photo, or their initials when there
 * is none. Decorative: the name always stands beside it, so it is hidden from
 * assistive technology. The photo is private and read through `/api/files`,
 * which serves it to its own account only (DEC-0265).
 */
export function Avatar({ initial, fileId = null, size = 'md' }: { initial: string; fileId?: string | null; size?: 'sm' | 'md' }) {
  return (
    <span className={size === 'sm' ? 'hz-avatar hz-avatar--sm' : 'hz-avatar'} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- a private file, never optimised */}
      {fileId ? <img src={'/api/files/' + fileId} alt="" width={40} height={40} /> : initial}
    </span>
  );
}
