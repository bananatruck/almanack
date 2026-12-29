/**
 * Everything the app reads and writes about people and their media.
 *
 * Each function takes the database and the ids it needs, so it can be tested
 * without a server. `viewerId` is whoever is looking, or null when signed out,
 * and every read that shows another person's data checks it here.
 */
import { and, asc, desc, eq, inArray, isNotNull, or, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { LogStatus, MediaType, ReviewVisibility } from "@/config/constants";
import type { MediaDetails } from "@/lib/providers/types";
import * as schema from "./db/schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const { users, mediaItems, ratings, logs, reviews, follows, lists, listItems } = schema;

export class NotAllowedError extends Error {}

/* ---------------------------------------------------------------- media */

const isItem = (provider: string, externalId: string, type: MediaType) =>
  and(
    eq(mediaItems.type, type),
    sql`${mediaItems.externalIds} @> ${JSON.stringify({ [`${provider}_id`]: externalId })}::jsonb`,
  );

/** The stored item for something a provider knows. Film 7 and show 7 are different items. */
export async function findItem(db: Db, provider: string, externalId: string, type: MediaType) {
  const [found] = await db.select().from(mediaItems).where(isItem(provider, externalId, type)).limit(1);
  return found ?? null;
}

export async function saveItem(db: Db, details: MediaDetails): Promise<string> {
  const found = await findItem(db, details.provider, details.externalId, details.type);
  if (found) return found.id;
  const [added] = await db
    .insert(mediaItems)
    .values({
      title: details.title.slice(0, 500),
      type: details.type,
      releaseDate: details.releaseDate?.slice(0, 20) ?? null,
      posterUrl: details.posterUrl,
      backdropUrl: details.backdropUrl,
      description: details.overview,
      externalIds: { [`${details.provider}_id`]: details.externalId },
      metadata: details.metadata,
    })
    .returning({ id: mediaItems.id });
  return added.id;
}

/* ------------------------------------------------------ ratings and logs */

export async function setRating(db: Db, userId: string, mediaItemId: string, score: number, isFavorite: boolean) {
  if (!Number.isInteger(score) || score < 1 || score > 5) throw new NotAllowedError("A rating is 1 to 5 stars.");
  await db
    .insert(ratings)
    .values({ userId, mediaItemId, score, isFavorite })
    .onConflictDoUpdate({
      target: [ratings.userId, ratings.mediaItemId],
      set: { score, isFavorite, updatedAt: new Date() },
    });
}

/** A score of 0 means "favourite, not rated". Removing the favourite then leaves nothing to keep. */
export async function toggleFavorite(db: Db, userId: string, mediaItemId: string): Promise<boolean> {
  const mine = and(eq(ratings.userId, userId), eq(ratings.mediaItemId, mediaItemId));
  const [current] = await db.select().from(ratings).where(mine).limit(1);
  if (!current) {
    await db.insert(ratings).values({ userId, mediaItemId, score: 0, isFavorite: true });
    return true;
  }
  if (current.isFavorite && current.score === 0) await db.delete(ratings).where(mine);
  else await db.update(ratings).set({ isFavorite: !current.isFavorite, updatedAt: new Date() }).where(mine);
  return !current.isFavorite;
}

export async function removeRating(db: Db, userId: string, ratingId: string) {
  await db.delete(ratings).where(and(eq(ratings.id, ratingId), eq(ratings.userId, userId)));
}

export interface LogInput {
  status: LogStatus;
  startedAt: Date | null;
  finishedAt: Date | null;
  progress: number | null;
}

export async function setLog(db: Db, userId: string, mediaItemId: string, input: LogInput) {
  await db
    .insert(logs)
    .values({ userId, mediaItemId, ...input })
    .onConflictDoUpdate({ target: [logs.userId, logs.mediaItemId], set: { ...input, updatedAt: new Date() } });
}

export async function removeLog(db: Db, userId: string, logId: string) {
  await db.delete(logs).where(and(eq(logs.id, logId), eq(logs.userId, userId)));
}

/** What one person has recorded about one item, plus the public average. */
export async function itemState(db: Db, mediaItemId: string, viewerId: string | null) {
  const [stats] = await db
    .select({
      average: sql<number | null>`round(avg(nullif(${ratings.score}, 0)), 1)::real`,
      count: sql<number>`count(nullif(${ratings.score}, 0))::int`,
    })
    .from(ratings)
    .where(eq(ratings.mediaItemId, mediaItemId));
  if (!viewerId) return { stats, rating: null, log: null };
  const [rating] = await db
    .select()
    .from(ratings)
    .where(and(eq(ratings.userId, viewerId), eq(ratings.mediaItemId, mediaItemId)));
  const [log] = await db
    .select()
    .from(logs)
    .where(and(eq(logs.userId, viewerId), eq(logs.mediaItemId, mediaItemId)));
  return { stats, rating: rating ?? null, log: log ?? null };
}

/* -------------------------------------------------------------- privacy */

/** A private profile is visible to its owner only. */
const profileVisible = (viewerId: string | null): SQL =>
  viewerId ? or(eq(users.isPublic, true), eq(users.id, viewerId))! : eq(users.isPublic, true);

const reviewVisible = (viewerId: string | null): SQL =>
  viewerId
    ? or(
        eq(reviews.visibility, "public"),
        eq(reviews.userId, viewerId),
        and(
          eq(reviews.visibility, "followers_only"),
          sql`exists (select 1 from ${follows} where ${follows.followerId} = ${viewerId} and ${follows.followedId} = ${reviews.userId})`,
        ),
      )!
    : eq(reviews.visibility, "public");

/* -------------------------------------------------------------- reviews */

export interface ReviewInput {
  body: string;
  hasSpoilers: boolean;
  visibility: ReviewVisibility;
}

/** One review per person per item. Saving again edits it. */
export async function saveReview(db: Db, userId: string, mediaItemId: string, input: ReviewInput) {
  const body = input.body.trim();
  if (!body) throw new NotAllowedError("Write something first.");
  if (body.length > 10_000) throw new NotAllowedError("A review can be up to 10,000 characters.");
  const values = { body, hasSpoilers: input.hasSpoilers, visibility: input.visibility };
  await db
    .insert(reviews)
    .values({ userId, mediaItemId, ...values })
    .onConflictDoUpdate({ target: [reviews.userId, reviews.mediaItemId], set: { ...values, updatedAt: new Date() } });
}

export async function deleteReview(db: Db, userId: string, reviewId: string) {
  await db.delete(reviews).where(and(eq(reviews.id, reviewId), eq(reviews.userId, userId)));
}

const reviewFields = {
  id: reviews.id,
  body: reviews.body,
  hasSpoilers: reviews.hasSpoilers,
  visibility: reviews.visibility,
  createdAt: reviews.createdAt,
  userId: users.id,
  username: users.username,
  name: users.name,
  score: ratings.score,
  item: { id: mediaItems.id, title: mediaItems.title, type: mediaItems.type, externalIds: mediaItems.externalIds, posterUrl: mediaItems.posterUrl },
};

export function findReviews(db: Db, viewerId: string | null, filter: { mediaItemId?: string; userId?: string }) {
  return db
    .select(reviewFields)
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .innerJoin(mediaItems, eq(mediaItems.id, reviews.mediaItemId))
    .leftJoin(ratings, and(eq(ratings.userId, reviews.userId), eq(ratings.mediaItemId, reviews.mediaItemId)))
    .where(
      and(
        profileVisible(viewerId),
        reviewVisible(viewerId),
        filter.mediaItemId ? eq(reviews.mediaItemId, filter.mediaItemId) : undefined,
        filter.userId ? eq(reviews.userId, filter.userId) : undefined,
      ),
    )
    .orderBy(desc(reviews.createdAt))
    .limit(50);
}

/* ---------------------------------------------------------------- lists */

export interface ListInput {
  title: string;
  description: string;
  isRanked: boolean;
  isPublic: boolean;
}

export async function createList(db: Db, userId: string, input: ListInput): Promise<string> {
  const title = input.title.trim();
  if (!title || title.length > 200) throw new NotAllowedError("A list needs a title of up to 200 characters.");
  const [added] = await db
    .insert(lists)
    .values({ ...input, title, description: input.description.trim() || null, userId })
    .returning({ id: lists.id });
  return added.id;
}

export async function deleteList(db: Db, userId: string, listId: string) {
  await db.delete(lists).where(and(eq(lists.id, listId), eq(lists.userId, userId)));
}

async function ownList(db: Db, userId: string, listId: string) {
  const [list] = await db.select({ id: lists.id }).from(lists).where(and(eq(lists.id, listId), eq(lists.userId, userId)));
  if (!list) throw new NotAllowedError("That list is not yours.");
}

export async function addToList(db: Db, userId: string, listId: string, mediaItemId: string) {
  await ownList(db, userId, listId);
  await db
    .insert(listItems)
    .values({
      listId,
      mediaItemId,
      position: sql`(select coalesce(max(${listItems.position}), 0) + 1 from ${listItems} where ${listItems.listId} = ${listId})`,
    })
    .onConflictDoNothing();
  await db.update(lists).set({ updatedAt: new Date() }).where(eq(lists.id, listId));
}

export async function removeFromList(db: Db, userId: string, listId: string, mediaItemId: string) {
  await ownList(db, userId, listId);
  await db.delete(listItems).where(and(eq(listItems.listId, listId), eq(listItems.mediaItemId, mediaItemId)));
}

const listVisible = (viewerId: string | null): SQL =>
  viewerId ? or(eq(lists.isPublic, true), eq(lists.userId, viewerId))! : eq(lists.isPublic, true);

export function listsOf(db: Db, ownerId: string, viewerId: string | null) {
  return db
    .select({
      id: lists.id,
      title: lists.title,
      description: lists.description,
      isRanked: lists.isRanked,
      isPublic: lists.isPublic,
      size: sql<number>`(select count(*) from ${listItems} where ${listItems.listId} = ${lists.id})::int`,
    })
    .from(lists)
    .innerJoin(users, eq(users.id, lists.userId))
    .where(and(eq(lists.userId, ownerId), listVisible(viewerId), profileVisible(viewerId)))
    .orderBy(desc(lists.updatedAt));
}

export async function getList(db: Db, listId: string, viewerId: string | null) {
  const [list] = await db
    .select({
      id: lists.id,
      title: lists.title,
      description: lists.description,
      isRanked: lists.isRanked,
      isPublic: lists.isPublic,
      ownerId: users.id,
      username: users.username,
    })
    .from(lists)
    .innerJoin(users, eq(users.id, lists.userId))
    .where(and(eq(lists.id, listId), listVisible(viewerId), profileVisible(viewerId)));
  if (!list) return null;
  const items = await db
    .select({ item: mediaItems, position: listItems.position })
    .from(listItems)
    .innerJoin(mediaItems, eq(mediaItems.id, listItems.mediaItemId))
    .where(eq(listItems.listId, listId))
    .orderBy(asc(listItems.position));
  return { ...list, items: items.map((row) => row.item) };
}

/* ------------------------------------------------- people and the shelf */

export async function getProfile(db: Db, username: string, viewerId: string | null) {
  const [user] = await db
    .select({ id: users.id, username: users.username, name: users.name, bio: users.bio, isPublic: users.isPublic, createdAt: users.createdAt })
    .from(users)
    .where(and(eq(users.username, username.toLowerCase()), profileVisible(viewerId)));
  if (!user) return null;
  const [counts] = await db
    .select({
      followers: sql<number>`(select count(*) from ${follows} where ${follows.followedId} = ${user.id})::int`,
      following: sql<number>`(select count(*) from ${follows} where ${follows.followerId} = ${user.id})::int`,
      isFollowing: sql<boolean>`exists (select 1 from ${follows} where ${follows.followedId} = ${user.id} and ${follows.followerId} = ${viewerId ?? user.id})`,
    })
    .from(users)
    .where(eq(users.id, user.id));
  return { ...user, ...counts, isOwn: viewerId === user.id };
}

export async function follow(db: Db, followerId: string, followedId: string) {
  if (followerId === followedId) throw new NotAllowedError("You cannot follow yourself.");
  const [target] = await db.select({ isPublic: users.isPublic }).from(users).where(eq(users.id, followedId));
  if (!target?.isPublic) throw new NotAllowedError("That profile cannot be followed.");
  await db.insert(follows).values({ followerId, followedId }).onConflictDoNothing();
}

export async function unfollow(db: Db, followerId: string, followedId: string) {
  await db.delete(follows).where(and(eq(follows.followerId, followerId), eq(follows.followedId, followedId)));
}

/** Everything someone has logged or rated, newest first. */
export async function shelfOf(db: Db, ownerId: string, viewerId: string | null) {
  const rows = await db
    .select({
      item: mediaItems,
      status: logs.status,
      progress: logs.progress,
      score: ratings.score,
      isFavorite: ratings.isFavorite,
      touchedAt: sql<string>`greatest(${logs.updatedAt}, ${ratings.updatedAt})`,
    })
    .from(mediaItems)
    .innerJoin(users, eq(users.id, ownerId))
    .leftJoin(logs, and(eq(logs.mediaItemId, mediaItems.id), eq(logs.userId, ownerId)))
    .leftJoin(ratings, and(eq(ratings.mediaItemId, mediaItems.id), eq(ratings.userId, ownerId)))
    .where(and(or(isNotNull(logs.id), isNotNull(ratings.id)), profileVisible(viewerId)))
    .orderBy(desc(sql`greatest(${logs.updatedAt}, ${ratings.updatedAt})`));
  return rows;
}

export interface FeedEntry {
  key: string;
  at: Date;
  username: string;
  what: string;
  item: { title: string; type: MediaType; externalIds: Record<string, string | number> | null };
}

/**
 * What the people someone follows did lately, with their own entries. Read
 * from the entries themselves, so a deleted or hidden one is never left behind.
 */
export async function feedFor(db: Db, viewerId: string, limit = 20): Promise<FeedEntry[]> {
  const followed = await db.select({ id: follows.followedId }).from(follows).where(eq(follows.followerId, viewerId));
  const who = [viewerId, ...followed.map((row) => row.id)];
  const item = { title: mediaItems.title, type: mediaItems.type, externalIds: mediaItems.externalIds };
  const [rated, logged, reviewed] = await Promise.all([
    db
      .select({ id: ratings.id, at: ratings.updatedAt, username: users.username, score: ratings.score, item })
      .from(ratings)
      .innerJoin(users, eq(users.id, ratings.userId))
      .innerJoin(mediaItems, eq(mediaItems.id, ratings.mediaItemId))
      .where(and(inArray(ratings.userId, who), profileVisible(viewerId)))
      .orderBy(desc(ratings.updatedAt))
      .limit(limit),
    db
      .select({ id: logs.id, at: logs.updatedAt, username: users.username, status: logs.status, item })
      .from(logs)
      .innerJoin(users, eq(users.id, logs.userId))
      .innerJoin(mediaItems, eq(mediaItems.id, logs.mediaItemId))
      .where(and(inArray(logs.userId, who), profileVisible(viewerId)))
      .orderBy(desc(logs.updatedAt))
      .limit(limit),
    db
      .select({ id: reviews.id, at: reviews.updatedAt, username: users.username, item })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .innerJoin(mediaItems, eq(mediaItems.id, reviews.mediaItemId))
      .where(and(inArray(reviews.userId, who), profileVisible(viewerId), reviewVisible(viewerId)))
      .orderBy(desc(reviews.updatedAt))
      .limit(limit),
  ]);
  return [
    ...rated.map((r) => ({ key: r.id, at: r.at, username: r.username, item: r.item, what: r.score ? `rated ${r.score} of 5` : "added to favourites" })),
    ...logged.map((l) => ({ key: l.id, at: l.at, username: l.username, item: l.item, what: `marked ${l.status}` })),
    ...reviewed.map((r) => ({ key: r.id, at: r.at, username: r.username, item: r.item, what: "reviewed" })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, limit);
}

/* -------------------------------------------------------------- account */

export async function updateProfile(db: Db, userId: string, input: { name: string; bio: string; isPublic: boolean }) {
  const name = input.name.trim();
  if (!name || name.length > 100) throw new NotAllowedError("A name needs 1 to 100 characters.");
  await db
    .update(users)
    .set({ name, bio: input.bio.trim().slice(0, 500) || null, isPublic: input.isPublic, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

/** Everything the app holds about one person, for them to download. */
export async function exportFor(db: Db, userId: string) {
  const [profile] = await db
    .select({ username: users.username, email: users.email, name: users.name, bio: users.bio, isPublic: users.isPublic, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, userId));
  const mine = await listsOf(db, userId, userId);
  return {
    profile,
    shelf: await shelfOf(db, userId, userId),
    reviews: await findReviews(db, userId, { userId }),
    lists: await Promise.all(mine.map((list) => getList(db, list.id, userId))),
    following: await db
      .select({ username: users.username })
      .from(follows)
      .innerJoin(users, eq(users.id, follows.followedId))
      .where(eq(follows.followerId, userId)),
  };
}
