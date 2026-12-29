import Link from "next/link";
import Image from "next/image";
import type { MediaSearchResult } from "@/lib/providers/types";
import Badge from "@/components/ui/badge";
import { typeColor } from "@/lib/links";

interface MediaCardProps {
  item: MediaSearchResult;
  className?: string;
}

export default function MediaCard({ item, className = "" }: MediaCardProps) {
  const href = `/media/${item.type}/${encodeURIComponent(item.externalId)}`;
  const year = item.releaseDate?.split("-")[0];

  return (
    <Link
      href={href}
      className={`
        group block rounded-[var(--radius-lg)] overflow-hidden
        bg-[var(--surface-glass)] border border-[var(--surface-glass-border)]
        transition-all duration-250 ease-out
        hover:shadow-[var(--shadow-md)] hover:-translate-y-1
        hover:border-[var(--surface-glass-strong)]
        ${className}
      `}
    >
      {/* Poster */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--bg-tertiary)]">
        {item.posterUrl ? (
          <Image
            src={item.posterUrl}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <p className="h-full p-3 pt-10 font-bold text-white" style={{ background: typeColor(item.type) }} aria-hidden="true">
            {item.title}
          </p>
        )}

        {/* Type badge */}
        <div className="absolute top-2 left-2">
          <Badge type={item.type} />
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="text-sm font-medium text-[var(--text-primary)] line-clamp-2 leading-tight">
          {item.title}
        </h3>
        <div className="flex items-center justify-between mt-1.5">
          {year && (
            <span className="text-xs text-[var(--text-tertiary)]">{year}</span>
          )}
          {item.rating ? (
            <span className="text-xs text-[var(--text-tertiary)]">{item.rating.toFixed(1)} of 5</span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
