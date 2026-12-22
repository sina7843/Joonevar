'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconButton } from '../ui/icon-button.tsx';

/**
 * DS *CompareTable* frame (CMPA1-051): the bar with «فقط تفاوت‌ها», the column
 * steps below 768 and the scroll box around the server-rendered rows. Equal
 * rows carry `--same`; the frame only hides them.
 */
export function CompareFrame({ count, clear, children }: { count: number; clear: ReactNode; children: ReactNode }) {
  const [diff, setDiff] = useState(false);
  const [first, setFirst] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const last = Math.max(count - 2, 0);
  const fa = (value: number) => value.toLocaleString('fa-IR');

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    // Two columns are visible, so one step is half the box; RTL scrolls to negative offsets.
    const onScroll = () => setFirst(Math.min(last, Math.round(Math.abs(element.scrollLeft) / (element.clientWidth / 2))));
    element.addEventListener('scroll', onScroll, { passive: true });
    return () => element.removeEventListener('scroll', onScroll);
  }, [last]);

  const step = (by: 1 | -1) => box.current?.scrollBy({ left: (-by * box.current.clientWidth) / 2, behavior: 'smooth' });

  return (
    <div className={diff ? 'hz-compare hz-compare--diff' : 'hz-compare'} style={{ ['--hz-compare-cols' as string]: String(count) }}>
      <div className="hz-compare__bar">
        <h2 className="hz-compare__title" id="compare-title">
          {'مقایسه ' + fa(count) + ' کالا'}
        </h2>
        <div className="hz-compare__tools">
          <label className="hz-check">
            <input type="checkbox" checked={diff} onChange={(event) => setDiff(event.target.checked)} data-testid="compare-diff" />
            <span className="hz-check__text">فقط تفاوت‌ها</span>
          </label>
          {clear}
        </div>
      </div>
      {count > 2 ? (
        <div className="hz-compare__nav">
          <span aria-live="polite">{'ستون ' + fa(first + 1) + ' و ' + fa(first + 2) + ' از ' + fa(count)}</span>
          <span className="hz-compare__nav-btns">
            <IconButton icon="caretLeft" mirror className="hz-icon-btn--outline" label="ستون قبلی" disabled={first === 0} onClick={() => step(-1)} />
            <IconButton icon="caretRight" mirror className="hz-icon-btn--outline" label="ستون بعدی" disabled={first >= last} onClick={() => step(1)} />
          </span>
        </div>
      ) : null}
      <div className="hz-compare__table">
        <div className="hz-compare__scroll" ref={box} role="table" aria-labelledby="compare-title" data-testid="compare-table">
          {children}
        </div>
      </div>
    </div>
  );
}
