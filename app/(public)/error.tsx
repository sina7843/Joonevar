'use client';

import { PageErrorState } from '../../src/ui/states.tsx';
import { Button } from '../../src/ui/button.tsx';

/**
 * A public page failed to render (Requirements-Phase-2 §22).
 *
 * Nothing about the failure reaches the visitor: the message and digest belong
 * in the server log. The shell stays in place, so the visitor can still leave.
 * DS PageStates error, not an Alert (CMPB-080).
 */
export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div data-testid="public-error">
      <PageErrorState
        action={
          <Button tone="secondary" iconStart="arrowClockwise" onClick={() => reset()}>
            تلاش دوباره
          </Button>
        }
      />
    </div>
  );
}
