import Link from "next/link";
import type { CSSProperties } from "react";
import { MEDIA_TYPE_LABELS, type MediaType } from "@/config/constants";
import { itemHref, typeColor } from "@/lib/links";

interface Entry {
  item: { id: string; title: string; type: MediaType; externalIds: Record<string, string | number> | null };
  score: number | null;
}

/** A shelf of spines. Taller means rated higher; unrated entries are the shortest. */
export default function Shelf({ entries }: { entries: Entry[] }) {
  return (
    <ul className="shelf" tabIndex={0} aria-label="Shelf">
      {entries.map(({ item, score }) => (
        <li key={item.id} className="list-none">
          <Link
            href={itemHref(item)}
            className="spine transition-[translate] duration-150"
            style={{ "--type": typeColor(item.type), "--tall": `${140 + (score ?? 0) * 20}px` } as CSSProperties}
            aria-label={`${item.title}, ${MEDIA_TYPE_LABELS[item.type]}${score ? `, ${score} of 5` : ""}`}
          >
            <span>{item.title}</span>
            {score ? <small aria-hidden="true">{score}</small> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
