'use client';

import { useId, useState } from 'react';
import { Icon } from './icon.tsx';

/** DS *AuditRow* text change: «قبل» / «بعد» blocks, two lines each until «نمایش متن کامل» (CMPA1-024). */
export function AuditText({ before, after }: { before: string | null; after: string | null }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const block = (tag: string, side: 'before' | 'after', text: string | null) => (
    <div className={'hz-audit-change__block hz-audit-change__block--' + side}>
      <span className="hz-audit-change__tag">{tag}</span>
      {text === null ? (
        <span className="hz-audit-change__unset">تعیین‌نشده</span>
      ) : (
        <bdi className="hz-audit-change__clamp [overflow-wrap:anywhere]" dir="auto">
          {text}
        </bdi>
      )}
    </div>
  );
  return (
    <div className={open ? 'hz-audit-change hz-audit-change--text hz-audit-change--open' : 'hz-audit-change hz-audit-change--text'}>
      <div id={id} className="flex flex-col gap-2xs">
        {block('قبل', 'before', before)}
        {block('بعد', 'after', after)}
      </div>
      <button
        type="button"
        className="hz-btn hz-btn--ghost hz-btn--sm hz-audit-change__toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {open ? 'بستن متن' : 'نمایش متن کامل'}
        <Icon name="caretDown" size="xs" />
      </button>
    </div>
  );
}
