import Image from "next/image";
import MediaActions, { type MediaActionsProps } from "@/components/media/media-actions";
import Badge from "@/components/ui/badge";
import StarRating from "@/components/ui/star-rating";
import { typeColor } from "@/lib/links";
import type { MediaDetails } from "@/lib/providers/types";

const SOURCES: Record<string, string> = { tmdb: "TMDB", anilist: "AniList", openlibrary: "Open Library" };

export default function MediaHero({ media, ...mine }: { media: MediaDetails } & Omit<MediaActionsProps, "media">) {
  const { runtime, episodes, chapters } = media.metadata as { runtime?: number; episodes?: number; chapters?: number };
  const facts = [
    media.releaseDate?.match(/\d{4}/)?.[0],
    runtime ? `${Math.floor(runtime / 60)}h ${runtime % 60}m` : null,
    episodes ? `${episodes} episodes` : null,
    chapters ? `${chapters} chapters` : null,
  ].filter(Boolean);

  return (
    <div className="grid gap-6 sm:grid-cols-[180px_1fr] lg:grid-cols-[240px_1fr] mb-10">
      <div className="w-36 sm:w-auto aspect-[2/3] relative" style={{ background: typeColor(media.type) }}>
        {media.posterUrl ? (
          <Image src={media.posterUrl} alt={`Cover of ${media.title}`} fill sizes="240px" className="object-cover" priority />
        ) : (
          <p className="p-4 font-bold text-white">{media.title}</p>
        )}
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <Badge type={media.type} size="md" />
          <span className="text-[var(--text-tertiary)]">{facts.join(", ")}</span>
        </div>
        <h1 className="text-3xl lg:text-5xl font-bold leading-[1.05] text-balance mb-4">{media.title}</h1>
        {media.genres.length > 0 && <p className="text-[var(--text-tertiary)] mb-4">{media.genres.slice(0, 6).join(", ")}</p>}
        {media.rating ? (
          <p className="flex flex-wrap items-center gap-2 mb-5">
            <StarRating rating={media.rating} showValue />
            <span className="text-sm text-[var(--text-tertiary)]">on {SOURCES[media.provider] ?? media.provider}</span>
          </p>
        ) : null}
        <MediaActions media={media} {...mine} />
      </div>
    </div>
  );
}
