import Link from "next/link";
import MediaCard from "@/components/media/media-card";
import type { MediaSearchResult } from "@/lib/providers/types";

interface MediaCarouselProps {
  title: string;
  items: MediaSearchResult[];
  viewAllHref: string;
}

export default function MediaCarousel({
  title,
  items,
  viewAllHref,
}: MediaCarouselProps) {
  if (items.length === 0) return null;

  return (
    <section className="mb-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          {title}
        </h2>
        <Link href={viewAllHref} className="underline underline-offset-4">
          Search more
        </Link>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin">
        {items.map((item) => (
          <MediaCard key={`${item.provider}-${item.externalId}`} item={item} className="shrink-0 w-[140px] sm:w-[160px]" />
        ))}
      </div>
    </section>
  );
}
