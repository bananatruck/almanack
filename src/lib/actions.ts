"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { LOG_STATUSES, REVIEW_VISIBILITY, SEARCHABLE_TYPES, type LogStatus, type MediaType, type ReviewVisibility } from "@/config/constants";
import { db } from "@/lib/db/client";
import * as library from "@/lib/library";
import { getMediaDetails } from "@/lib/providers";
import { requireViewer } from "@/lib/session";

/** Actions answer with an error to show, because Next hides thrown messages in production. */
export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

async function attempt<T>(work: (userId: string) => Promise<T>): Promise<Result<T>> {
  const viewer = await requireViewer();
  try {
    const data = await work(viewer.id);
    refresh();
    return { ok: true, data };
  } catch (error) {
    if (error instanceof library.NotAllowedError) return { ok: false, error: error.message };
    if (error instanceof z.ZodError) return { ok: false, error: "Something in that form is not valid." };
    console.error(error);
    return { ok: false, error: "That did not save. Try again." };
  }
}

const mediaRef = z.object({
  externalId: z.string().min(1).max(100),
  type: z.enum(SEARCHABLE_TYPES),
});
export type MediaRef = { externalId: string; type: MediaType };

/** Look the item up at its source rather than trusting a title sent by the browser. */
async function itemFor(ref: MediaRef): Promise<string> {
  const { externalId, type } = mediaRef.parse(ref);
  const details = await getMediaDetails(externalId, type);
  if (!details) throw new library.NotAllowedError("That item could not be found at its source.");
  return library.saveItem(db, details);
}

const day = z.iso.date().nullable().transform((value) => (value ? new Date(value) : null));
const uuid = z.uuid();

export async function rateMedia(ref: MediaRef, score: number, isFavorite: boolean) {
  return attempt(async (userId) => library.setRating(db, userId, await itemFor(ref), score, Boolean(isFavorite)));
}

export async function toggleFavorite(ref: MediaRef) {
  return attempt(async (userId) => library.toggleFavorite(db, userId, await itemFor(ref)));
}

export async function removeRating(ratingId: string) {
  return attempt((userId) => library.removeRating(db, userId, uuid.parse(ratingId)));
}

export async function logMedia(
  ref: MediaRef,
  input: { status: LogStatus; startedAt: string | null; finishedAt: string | null; progress: number | null },
) {
  return attempt(async (userId) => {
    const log = z
      .object({
        status: z.enum(Object.values(LOG_STATUSES) as [LogStatus, ...LogStatus[]]),
        startedAt: day,
        finishedAt: day,
        progress: z.number().int().min(0).max(1_000_000).nullable(),
      })
      .parse(input);
    return library.setLog(db, userId, await itemFor(ref), log);
  });
}

export async function removeLog(logId: string) {
  return attempt((userId) => library.removeLog(db, userId, uuid.parse(logId)));
}

export async function saveReview(ref: MediaRef, input: library.ReviewInput) {
  return attempt(async (userId) => {
    const review = z
      .object({
        body: z.string(),
        hasSpoilers: z.boolean(),
        visibility: z.enum(Object.values(REVIEW_VISIBILITY) as [ReviewVisibility, ...ReviewVisibility[]]),
      })
      .parse(input);
    return library.saveReview(db, userId, await itemFor(ref), review);
  });
}

export async function deleteReview(reviewId: string) {
  return attempt((userId) => library.deleteReview(db, userId, uuid.parse(reviewId)));
}

export async function createList(input: library.ListInput) {
  return attempt((userId) => {
    const list = z
      .object({ title: z.string(), description: z.string().max(2000), isRanked: z.boolean(), isPublic: z.boolean() })
      .parse(input);
    return library.createList(db, userId, list);
  });
}

export async function deleteList(listId: string) {
  return attempt((userId) => library.deleteList(db, userId, uuid.parse(listId)));
}

export async function addToList(listId: string, ref: MediaRef) {
  return attempt(async (userId) => library.addToList(db, userId, uuid.parse(listId), await itemFor(ref)));
}

export async function removeFromList(listId: string, mediaItemId: string) {
  return attempt((userId) => library.removeFromList(db, userId, uuid.parse(listId), uuid.parse(mediaItemId)));
}

export async function setFollowing(userId: string, following: boolean) {
  return attempt((viewerId) =>
    following ? library.follow(db, viewerId, uuid.parse(userId)) : library.unfollow(db, viewerId, uuid.parse(userId)),
  );
}

export async function updateProfile(input: { name: string; bio: string; isPublic: boolean }) {
  return attempt((userId) => {
    const profile = z.object({ name: z.string(), bio: z.string(), isPublic: z.boolean() }).parse(input);
    return library.updateProfile(db, userId, profile);
  });
}
