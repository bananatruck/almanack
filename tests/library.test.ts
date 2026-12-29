import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/lib/db/schema";
import * as library from "@/lib/library";
import type { MediaDetails } from "@/lib/providers/types";

let db: library.Db;
let ada: string;
let bo: string;

const film = (over: Partial<MediaDetails> = {}): MediaDetails => ({
  externalId: "7",
  title: "Arrival",
  type: "movie",
  posterUrl: null,
  backdropUrl: null,
  releaseDate: "2016-11-10",
  overview: null,
  rating: null,
  genres: [],
  metadata: {},
  provider: "tmdb",
  ...over,
});

beforeAll(async () => {
  const pg = drizzle(new PGlite(), { schema });
  await migrate(pg, { migrationsFolder: "src/lib/db/migrations" });
  db = pg as unknown as library.Db;
});

beforeEach(async () => {
  await db.delete(schema.users);
  await db.delete(schema.mediaItems);
  const added = await db
    .insert(schema.users)
    .values([
      { username: "ada", email: "ada@example.com", name: "Ada" },
      { username: "bo", email: "bo@example.com", name: "Bo" },
    ])
    .returning({ id: schema.users.id });
  [ada, bo] = added.map((row) => row.id);
});

const privateProfile = (id: string) => library.updateProfile(db, id, { name: "Hidden", bio: "", isPublic: false });

describe("media items", () => {
  it("stores each provider's item once", async () => {
    expect(await library.saveItem(db, film())).toBe(await library.saveItem(db, film()));
  });

  it("does not mix up a film and a show that share an id", async () => {
    const show = await library.saveItem(db, film({ type: "tv_show", title: "Other" }));
    expect(await library.saveItem(db, film())).not.toBe(show);
  });
});

describe("ratings and logs", () => {
  it("averages ratings and leaves out favourites with no score", async () => {
    const item = await library.saveItem(db, film());
    await library.setRating(db, ada, item, 4, false);
    await library.toggleFavorite(db, bo, item);
    expect((await library.itemState(db, item, ada)).stats).toEqual({ average: 4, count: 1 });
  });

  it("refuses a score outside 1 to 5", async () => {
    const item = await library.saveItem(db, film());
    await expect(library.setRating(db, ada, item, 6, false)).rejects.toThrow(library.NotAllowedError);
  });

  it("removing a favourite that was never rated leaves nothing behind", async () => {
    const item = await library.saveItem(db, film());
    expect(await library.toggleFavorite(db, ada, item)).toBe(true);
    expect(await library.toggleFavorite(db, ada, item)).toBe(false);
    expect(await library.shelfOf(db, ada, ada)).toEqual([]);
  });

  it("only lets you remove your own log", async () => {
    const item = await library.saveItem(db, film());
    await library.setLog(db, ada, item, { status: "watching", startedAt: null, finishedAt: null, progress: null });
    const { log } = await library.itemState(db, item, ada);
    await library.removeLog(db, bo, log!.id);
    expect(await library.shelfOf(db, ada, ada)).toHaveLength(1);
    await library.removeLog(db, ada, log!.id);
    expect(await library.shelfOf(db, ada, ada)).toEqual([]);
  });
});

describe("reviews", () => {
  const review = (visibility: "public" | "private" | "followers_only") => ({ body: "Good.", hasSpoilers: false, visibility });
  const seenBy = async (viewer: string | null) => (await library.findReviews(db, viewer, { userId: ada })).length;

  it("shows a public review to everyone", async () => {
    await library.saveReview(db, ada, await library.saveItem(db, film()), review("public"));
    expect([await seenBy(ada), await seenBy(bo), await seenBy(null)]).toEqual([1, 1, 1]);
  });

  it("shows a followers review to followers only", async () => {
    await library.saveReview(db, ada, await library.saveItem(db, film()), review("followers_only"));
    expect(await seenBy(bo)).toBe(0);
    await library.follow(db, bo, ada);
    expect([await seenBy(bo), await seenBy(null)]).toEqual([1, 0]);
  });

  it("shows a private review to its writer only, and keeps it out of feeds", async () => {
    await library.saveReview(db, ada, await library.saveItem(db, film()), review("private"));
    await library.follow(db, bo, ada);
    expect([await seenBy(ada), await seenBy(bo)]).toEqual([1, 0]);
    expect(await library.feedFor(db, bo)).toEqual([]);
  });

  it("edits instead of adding a second one, and cannot be deleted by others", async () => {
    const item = await library.saveItem(db, film());
    await library.saveReview(db, ada, item, review("public"));
    await library.saveReview(db, ada, item, { ...review("public"), body: "Better." });
    const [only, ...rest] = await library.findReviews(db, null, { mediaItemId: item });
    expect([only.body, rest]).toEqual(["Better.", []]);
    await library.deleteReview(db, bo, only.id);
    expect(await seenBy(null)).toBe(1);
  });
});

describe("lists", () => {
  const input = { title: "Rainy days", description: "", isRanked: true, isPublic: false };

  it("keeps the order items were added in, once each", async () => {
    const list = await library.createList(db, ada, input);
    const first = await library.saveItem(db, film());
    const second = await library.saveItem(db, film({ externalId: "8", title: "Dune" }));
    for (const item of [first, second, first]) await library.addToList(db, ada, list, item);
    expect((await library.getList(db, list, ada))!.items.map((i) => i.title)).toEqual(["Arrival", "Dune"]);
    expect((await library.listsOf(db, ada, ada))[0].size).toBe(2);
  });

  it("hides a private list and refuses other people's changes", async () => {
    const list = await library.createList(db, ada, input);
    expect(await library.getList(db, list, bo)).toBeNull();
    expect(await library.listsOf(db, ada, bo)).toEqual([]);
    await expect(library.addToList(db, bo, list, await library.saveItem(db, film()))).rejects.toThrow("not yours");
  });
});

describe("profiles", () => {
  it("counts followers and says whether the viewer follows", async () => {
    await library.follow(db, bo, ada);
    expect(await library.getProfile(db, "ada", bo)).toMatchObject({ followers: 1, isFollowing: true, isOwn: false });
    await library.unfollow(db, bo, ada);
    expect(await library.getProfile(db, "ada", bo)).toMatchObject({ followers: 0, isFollowing: false });
  });

  it("a private profile hides everything, even from someone who already follows", async () => {
    const item = await library.saveItem(db, film());
    await library.setRating(db, ada, item, 5, true);
    await library.saveReview(db, ada, item, { body: "Mine.", hasSpoilers: false, visibility: "public" });
    const list = await library.createList(db, ada, { title: "L", description: "", isRanked: false, isPublic: true });
    await library.follow(db, bo, ada);
    await privateProfile(ada);
    expect(await library.getProfile(db, "ada", bo)).toBeNull();
    expect(await library.shelfOf(db, ada, bo)).toEqual([]);
    expect(await library.findReviews(db, bo, { mediaItemId: item })).toEqual([]);
    expect(await library.getList(db, list, bo)).toBeNull();
    expect(await library.feedFor(db, bo)).toEqual([]);
    expect(await library.shelfOf(db, ada, ada)).toHaveLength(1);
  });

  it("refuses following a private profile or yourself", async () => {
    await privateProfile(ada);
    await expect(library.follow(db, bo, ada)).rejects.toThrow();
    await expect(library.follow(db, bo, bo)).rejects.toThrow();
  });

  it("feeds what followed people did", async () => {
    await library.setRating(db, ada, await library.saveItem(db, film()), 5, false);
    expect(await library.feedFor(db, bo)).toEqual([]);
    await library.follow(db, bo, ada);
    expect(await library.feedFor(db, bo)).toMatchObject([{ username: "ada", what: "rated 5 of 5", item: { title: "Arrival" } }]);
  });
});

it("exports what the app holds, and deleting the account removes it all", async () => {
  const item = await library.saveItem(db, film());
  await library.setRating(db, ada, item, 5, false);
  await library.saveReview(db, ada, item, { body: "Yes.", hasSpoilers: false, visibility: "private" });
  await library.addToList(db, ada, await library.createList(db, ada, { title: "L", description: "", isRanked: false, isPublic: true }), item);
  const data = await library.exportFor(db, ada);
  expect([data.profile.email, data.shelf.length, data.reviews.length, data.lists[0]!.items.length]).toEqual(["ada@example.com", 1, 1, 1]);
  await db.delete(schema.users);
  for (const table of [schema.ratings, schema.reviews, schema.lists, schema.listItems]) {
    expect(await db.select().from(table)).toEqual([]);
  }
});
