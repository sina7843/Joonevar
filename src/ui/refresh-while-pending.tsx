'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * While a payment is «در حال تأیید», asks the server again every 10 seconds
 * (the return page re-verifies on each render) and stops once the page shows a
 * settled outcome, because then this island is no longer rendered.
 */
export function RefreshWhilePending({ everyMs = 10_000 }: { everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(timer);
  }, [router, everyMs]);
  return (
    <p className="hz-caption" aria-live="polite">
      وضعیت هر ده ثانیه دوباره پرسیده می‌شود.
    </p>
  );
}
