import { db } from '../db/client.ts';
import type { QueueCard } from '../admin/queues.ts';
import { ageState, reviewClock } from '../operations/service.ts';
import { ageInDays, QueueTiles } from './queue.tsx';

/** An environment home's queue tiles (P09 › Anatomy 3): count, oldest age, and the overdue flag from the review clock. */
export async function QueueBoard({ queues, testId = 'queue-board' }: { queues: readonly QueueCard[]; testId?: string }) {
  const clock = await reviewClock(db());
  return (
    <QueueTiles
      testId={testId}
      tiles={queues.map((queue) => {
        const days = ageInDays(queue.oldestAt);
        return {
          href: queue.href,
          name: queue.labelFa,
          count: queue.waiting,
          oldestDays: days,
          age: ageState(days, clock),
          testId: 'queue-' + queue.key,
        };
      })}
    />
  );
}
