/** Up to two initials from a Persian name («سارا احمدی» → «س‌ا»), DS Avatar (CMPA1-026). */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.length === 0 ? 'ح' : words.slice(0, 2).map((word) => word.charAt(0)).join('\u200c');
}

/**
 * DS *Avatar* (`.hz-avatar`): the holder's photo, or their initials when there
 * is none. Decorative: the name always stands beside it, so it is hidden from
 * assistive technology. The photo is private and read through `/api/files`,
 * which serves it to its own account, and to other signed-in people only while
 * the holder agrees to it (DEC-0265, DEC-0289).
 */
export function Avatar({ initial, fileId = null, size = 'md' }: { initial: string; fileId?: string | null; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  return (
    <span className={size === 'md' ? 'hz-avatar' : 'hz-avatar hz-avatar--' + size} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- a private file, never optimised */}
      {fileId ? <img src={'/api/files/' + fileId} alt="" width={40} height={40} /> : initial}
    </span>
  );
}
