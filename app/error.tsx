'use client';

import { PageErrorState } from '../src/ui/states.tsx';
import { Button, ButtonLink } from '../src/ui/button.tsx';

/**
 * Any signed-in page failed to render (P09/P10 error state, RTO-013).
 *
 * Nothing about the failure reaches the visitor: the message and digest belong
 * in the server log.
 * DS PageStates error, not an Alert (CMPB-080).
 */
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div data-testid="app-error" className="hz-container py-s40">
      <PageErrorState
        action={
          <>
            <Button tone="secondary" iconStart="arrowClockwise" onClick={() => reset()}>
              تلاش دوباره
            </Button>
            <ButtonLink tone="ghost" href="/dashboard">
              بازگشت به خانه
            </ButtonLink>
          </>
        }
      />
    </div>
  );
}
