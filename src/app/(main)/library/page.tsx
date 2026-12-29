import type { Metadata } from "next";
import Link from "next/link";
import Badge from "@/components/ui/badge";
import Empty from "@/components/ui/empty";
import StarRating from "@/components/ui/star-rating";
import { LOG_STATUSES } from "@/config/constants";
import { db } from "@/lib/db/client";
import { shelfOf } from "@/lib/library";
import { itemHref } from "@/lib/links";
import { requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Library" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const viewer = await requireViewer();
  const { status } = await searchParams;
  const all = await shelfOf(db, viewer.id, viewer.id);
  const used = Object.values(LOG_STATUSES).filter((s) => all.some((entry) => entry.status === s));
  const shown = status ? all.filter((entry) => entry.status === status) : all;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-4">Library</h1>
      {used.length > 0 && (
        <nav aria-label="Filter by status" className="flex flex-wrap gap-x-5 gap-y-1 mb-4">
          {["", ...used].map((s) => (
            <Link
              key={s}
              href={s ? `/library?status=${s}` : "/library"}
              aria-current={(status ?? "") === s ? "page" : undefined}
              className="capitalize py-1 aria-[current]:font-bold aria-[current]:underline underline-offset-4"
            >
              {s || "Everything"}
            </Link>
          ))}
        </nav>
      )}
      {shown.length ? (
        <ul className="divide-y divide-[var(--border-secondary)]">
          {shown.map((entry) => (
            <li key={entry.item.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              <Badge type={entry.item.type} />
              <Link href={itemHref(entry.item)} className="font-semibold underline underline-offset-4 mr-auto">
                {entry.item.title}
              </Link>
              <span className="text-sm capitalize text-[var(--text-tertiary)]">
                {entry.status}
                {entry.progress ? `, at ${entry.progress}` : ""}
              </span>
              {entry.score ? <StarRating rating={entry.score} size="sm" /> : null}
            </li>
          ))}
        </ul>
      ) : (
        <Empty>
          Nothing here. <Link href="/search" className="underline underline-offset-4">Search</Link> to add something.
        </Empty>
      )}
      <p className="mt-10 text-sm">
        <a href="/api/export" className="underline underline-offset-4">Download everything as JSON</a>
      </p>
    </div>
  );
}
