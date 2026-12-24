/**
 * The review queues of Requirements-Phase-2 §21 (PROMPT-016).
 *
 * §21 asks for the queues to exist "with independent permissions". They already
 * do — each was built by the prompt that owns it — so this module adds no queue
 * of its own. It asks each one how much work is waiting, and asks it as the
 * signed-in actor, so an operator sees exactly the queues they may open and
 * nothing about the ones they may not.
 *
 * A queue that refuses the actor is left out rather than shown as zero: zero is
 * a fact about the queue, and we do not have that fact when we are not allowed
 * to read it.
 */
import type { DbClient } from '../db/client.ts';
import type { Actor } from '../authz/actor.ts';
import { AppError } from '../domain/errors.ts';
import { vetApplicationQueue } from '../vets/onboarding.ts';
import { centreClaimQueue } from '../centres/claims.ts';
import { suggestionQueue } from '../suggestions/service.ts';
import { openReportQueue } from '../moderation/service.ts';
import { clubReportQueue } from '../clubs/service.ts';
import { appealQueue, listingReportQueue, messageReportQueue } from '../marketplace/listing-moderation.ts';
import { disputeQueue } from '../marketplace/disputes.ts';
import { stuckHandovers } from '../marketplace/handover.ts';
import { refundQueue } from '../marketplace/refunds.ts';
import { sellerReviewQueue } from '../commerce/sellers.ts';
import { productReviewQueue } from '../commerce/catalog.ts';
import { finderAppealQueue, finderReportQueue } from '../finder/reports.ts';

export interface QueueCard {
  readonly key: string;
  readonly labelFa: string;
  readonly href: string;
  /** How many cases are waiting right now. */
  readonly waiting: number;
  /** When the oldest waiting case was first submitted; null when empty or when the queue records no such time. */
  readonly oldestAt: Date | null;
}

interface QueueAnswer {
  readonly total: number;
  readonly oldestAt: Date | null;
}

/** A queue the actor may not read is absent, not zero. */
async function ask(
  key: string,
  labelFa: string,
  href: string,
  read: () => Promise<QueueAnswer>,
): Promise<QueueCard | null> {
  try {
    const answer = await read();
    return { key, labelFa, href, waiting: Number(answer.total ?? 0), oldestAt: answer.oldestAt };
  } catch (error) {
    if (error instanceof AppError && (error.code === 'FORBIDDEN' || error.code === 'UNAUTHENTICATED')) return null;
    throw error;
  }
}

/** A paged queue read oldest first: its only row is the oldest case. */
async function first<Row>(page: Promise<{ total: number; items: readonly Row[] }>, at: (row: Row) => Date | null): Promise<QueueAnswer> {
  const { total, items } = await page;
  return { total, oldestAt: items[0] ? at(items[0]) : null };
}

/** A queue whose service returns every waiting row. */
async function whole<Row>(rows: Promise<readonly Row[]>, at: (row: Row) => Date | null): Promise<QueueAnswer> {
  const list = await rows;
  const times = list.flatMap((row) => at(row)?.getTime() ?? []);
  return { total: list.length, oldestAt: times.length === 0 ? null : new Date(Math.min(...times)) };
}

const readable = (cards: readonly (QueueCard | null)[]): QueueCard[] => cards.filter((card): card is QueueCard => card !== null);

const contentReports = (database: DbClient, actor: Actor) =>
  ask('content-reports', 'گزارش‌های محتوا', '/content/reports', () =>
    first(openReportQueue(database, actor, { page: 1, pageSize: 1 }), (row) => row.firstAt),
  );

/**
 * Every queue this actor may open, with the number of cases waiting in it.
 *
 * The counts come from the same functions the queue pages themselves use, so a
 * number on this board can never disagree with the page it links to.
 */
export async function queueBoard(database: DbClient, actor: Actor): Promise<QueueCard[]> {
  const one = { view: 'OPEN' as const, page: 1, pageSize: 1, sort: 'oldest' as const };
  return readable(
    await Promise.all([
      ask('vet-applications', 'درخواست‌های دامپزشک', '/review/vets', () =>
        first(vetApplicationQueue(database, actor, one), (row) => row.createdAt),
      ),
      ask('centre-claims', 'Claim مراکز', '/review/centres/claims', () =>
        first(centreClaimQueue(database, actor, one), (row) => row.createdAt),
      ),
      ask('suggestions', 'پیشنهادهای کاربران', '/review/suggestions', () =>
        first(suggestionQueue(database, actor, one), (row) => row.createdAt),
      ),
      contentReports(database, actor),
    ]),
  );
}

/** The content desk's queues (RTO-014). */
export async function contentQueueBoard(database: DbClient, actor: Actor): Promise<QueueCard[]> {
  return readable(
    await Promise.all([
      contentReports(database, actor),
      ask('club-reports', 'گزارش کلاب‌ها', '/content/clubs', () =>
        whole(clubReportQueue(database, actor), (row) => row.firstReportedAt),
      ),
    ]),
  );
}

/** The market desk's queues: each role sees the ones its capabilities open (RTO-014). */
export async function marketQueueBoard(database: DbClient, actor: Actor): Promise<QueueCard[]> {
  return readable(
    await Promise.all([
      ask('listing-reports', 'گزارش آگهی‌ها', '/market/listings', () =>
        whole(listingReportQueue(database, actor), (row) => row.firstReportedAt),
      ),
      ask('listing-appeals', 'اعتراض آگهی‌ها', '/market/listings', () =>
        whole(appealQueue(database, actor), (row) => row.createdAt),
      ),
      ask('message-reports', 'گزارش پیام‌ها', '/market/messages', () =>
        whole(messageReportQueue(database, actor), (row) => row.createdAt),
      ),
      ask('sellers', 'پرونده فروشندگان', '/market/sellers', () =>
        whole(sellerReviewQueue(database, actor), (row) => row.submittedAt),
      ),
      ask('catalog', 'بررسی کاتالوگ', '/market/catalog', () =>
        whole(productReviewQueue(database, actor), (row) => row.createdAt),
      ),
      ask('disputes', 'پرونده‌های اختلاف', '/market/disputes', () =>
        whole(disputeQueue(database, actor), (row) => row.createdAt),
      ),
      // A handover has a planned day, not a submission time, so it shows no age.
      ask('handovers', 'تحویل‌های متوقف', '/market/handovers', () => whole(stuckHandovers(database, actor), () => null)),
      ask('refunds', 'استرداد بیعانه', '/market/refunds', () =>
        whole(refundQueue(database, actor), (row) => row.createdAt),
      ),
      ask('finder-reports', 'گزارش‌های جفت‌یابی', '/market/finder/reports', () =>
        whole(finderReportQueue(database, actor, { status: 'OPEN' }), (row) => row.createdAt),
      ),
      ask('finder-appeals', 'اعتراض جفت‌یابی', '/market/finder/reports', () =>
        whole(finderAppealQueue(database, actor), (row) => row.appeal.createdAt),
      ),
    ]),
  );
}
