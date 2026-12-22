import { and, eq, or, sql } from 'drizzle-orm';
import type { DbClient } from '../db/client.ts';
import type { Actor } from '../authz/actor.ts';
import { centres } from '../db/schema/vets.ts';
import { communities, communityManagers } from '../db/schema/communities.ts';
import { sellerMembers } from '../db/schema/commerce.ts';

/** Which of the account's own spaces exist, for the sidebar's «حساب من» group (SHL-019). A link, never a permission. */
export async function ownedSpaces(database: DbClient, actor: Actor): Promise<{ centre: boolean; club: boolean; shop: boolean }> {
  const me = actor.accountId;
  const [row] = await database.execute<{ centre: boolean; club: boolean; shop: boolean }>(sql`select
    exists (select 1 from ${centres} where ${eq(centres.ownerAccountId, me)}) as centre,
    exists (select 1 from ${communities} left join ${communityManagers} on ${eq(communityManagers.communityId, communities.id)}
      where ${and(eq(communities.kind, 'CLUB'), or(eq(communities.ownerAccountId, me), and(eq(communityManagers.accountId, me), eq(communityManagers.status, 'ACCEPTED'))))}) as club,
    exists (select 1 from ${sellerMembers} where ${and(eq(sellerMembers.accountId, me), eq(sellerMembers.status, 'ACTIVE'))}) as shop`).then((result) => result.rows);
  return row ?? { centre: false, club: false, shop: false };
}
