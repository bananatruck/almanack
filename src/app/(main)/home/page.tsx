import type { Metadata } from "next";
import Link from "next/link";
import MediaCarousel from "@/components/media/media-carousel";
import Shelf from "@/components/media/shelf";
import Empty from "@/components/ui/empty";
import { db } from "@/lib/db/client";
import { feedFor, shelfOf } from "@/lib/library";
import { itemHref } from "@/lib/links";
import { getTrendingMedia } from "@/lib/providers";
import { requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Home" };

const UNDER_WAY = ["watching", "reading", "rewatching"];

export default async function HomePage() {
  const viewer = await requireViewer();
  const [feed, shelf, ...trending] = await Promise.all([
    feedFor(db, viewer.id),
    shelfOf(db, viewer.id, viewer.id),
    // A source that is down or has no key only loses its own row.
    ...(["movie", "tv_show", "anime"] as const).map((type) => getTrendingMedia(type).catch(() => [])),
  ]);
  const underWay = shelf.filter((entry) => entry.status && UNDER_WAY.includes(entry.status));

  return (
    <div className="space-y-12">
      <section>
        <h1 className="text-3xl font-bold mb-4">{underWay.length ? "Still going" : `Hello, ${viewer.name}`}</h1>
        {underWay.length ? (
          <Shelf entries={underWay} />
        ) : (
          <Empty>
            Nothing is under way. <Link href="/search" className="underline underline-offset-4">Search</Link> for
            something you are watching or reading and log it.
          </Empty>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold mb-2">Lately</h2>
        {feed.length ? (
          <ul className="divide-y divide-[var(--border-secondary)]">
            {feed.map((entry) => (
              <li key={entry.key} className="py-3">
                <Link href={`/profile/${entry.username}`} className="font-semibold">{entry.username}</Link> {entry.what}:{" "}
                <Link href={itemHref(entry.item)} className="underline underline-offset-4">{entry.item.title}</Link>{" "}
                <time dateTime={entry.at.toISOString()} className="text-sm text-[var(--text-tertiary)] whitespace-nowrap">
                  {entry.at.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>What you and the people you follow log, rate and review shows up here.</Empty>
        )}
      </section>

      <div>
        <MediaCarousel title="Popular films this week" items={trending[0]} viewAllHref="/search?type=movie" />
        <MediaCarousel title="Popular shows this week" items={trending[1]} viewAllHref="/search?type=tv_show" />
        <MediaCarousel title="Popular anime" items={trending[2]} viewAllHref="/search?type=anime" />
      </div>
    </div>
  );
}
