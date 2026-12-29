import type { MediaType, SEARCHABLE_TYPES } from "@/config/constants";
import type { IMediaProvider, MediaDetails, MediaSearchResult } from "./types";
import { anilistProvider } from "./anilist";
import { openLibraryProvider } from "./openlibrary";
import { tmdbProvider } from "./tmdb";

/** The source for each type. A type without one cannot be searched or logged. */
const PROVIDERS: Record<(typeof SEARCHABLE_TYPES)[number], IMediaProvider> &
  Partial<Record<MediaType, IMediaProvider>> = {
  movie: tmdbProvider,
  tv_show: tmdbProvider,
  anime: anilistProvider,
  manga: anilistProvider,
  book: openLibraryProvider,
};

/** Search one type, or every source at once. A source that fails is left out. */
export async function searchMedia(query: string, type?: MediaType): Promise<MediaSearchResult[]> {
  if (type) return (await PROVIDERS[type]?.search(query, type)) ?? [];

  const answers = await Promise.allSettled([
    tmdbProvider.search(query),
    openLibraryProvider.search(query, "book"),
    anilistProvider.search(query, "anime"),
    anilistProvider.search(query, "manga"),
  ]);
  const lists = answers.map((answer) => (answer.status === "fulfilled" ? answer.value : []));

  // Take turns, so the best match from each source is near the top.
  const longest = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat();
}

export async function getMediaDetails(externalId: string, type: MediaType): Promise<MediaDetails | null> {
  return (await PROVIDERS[type]?.getDetails(externalId, type)) ?? null;
}

export async function getTrendingMedia(type: MediaType): Promise<MediaSearchResult[]> {
  return (await PROVIDERS[type]?.getTrending(type)) ?? [];
}
