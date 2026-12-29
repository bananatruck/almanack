import type { MediaSearchResult } from "@/lib/providers/types";
import MediaCard from "./media-card";

interface MediaGridProps {
  items: MediaSearchResult[];
  className?: string;
}

export default function MediaGrid({ items, className = "" }: MediaGridProps) {
  if (items.length === 0) {
    return (
      <p className="py-10">Nothing matched. Try fewer words, or another tab.</p>
    );
  }

  return (
    <div
      className={`
        grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4
        ${className}
      `}
    >
      {items.map((item, index) => (
        <div
          key={`${item.provider}-${item.externalId}`}
          className="animate-fade-in"
          style={{ animationDelay: `${index * 30}ms` }}
        >
          <MediaCard item={item} />
        </div>
      ))}
    </div>
  );
}
