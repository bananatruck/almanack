import Link from "next/link";
import type { listsOf } from "@/lib/library";

export default function ListLinks({ lists }: { lists: Awaited<ReturnType<typeof listsOf>> }) {
  return (
    <ul className="divide-y divide-[var(--border-secondary)]">
      {lists.map((list) => (
        <li key={list.id} className="py-4">
          <Link href={`/lists/${list.id}`} className="font-semibold underline underline-offset-4">
            {list.title}
          </Link>
          <p className="text-sm text-[var(--text-tertiary)]">
            {list.size === 1 ? "1 entry" : `${list.size} entries`}
            {list.isPublic ? "" : ", only you can see it"}
          </p>
          {list.description && <p className="mt-1 max-w-prose">{list.description}</p>}
        </li>
      ))}
    </ul>
  );
}
