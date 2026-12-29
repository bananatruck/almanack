import Link from "next/link";
import StarRating from "@/components/ui/star-rating";
import type { findReviews } from "@/lib/library";
import { itemHref } from "@/lib/links";

type Review = Awaited<ReturnType<typeof findReviews>>[number];
const AUDIENCE = { public: "", followers_only: "Followers only", private: "Only you" };

export default function ReviewList({ reviews, showItem = false }: { reviews: Review[]; showItem?: boolean }) {
  return (
    <ul className="divide-y divide-[var(--border-secondary)]">
      {reviews.map((review) => (
        <li key={review.id} className="py-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
            {showItem ? (
              <Link href={itemHref(review.item)} className="font-semibold underline underline-offset-4">
                {review.item.title}
              </Link>
            ) : (
              <Link href={`/profile/${review.username}`} className="font-semibold underline underline-offset-4">
                {review.name}
              </Link>
            )}
            {review.score ? <StarRating rating={review.score} size="sm" /> : null}
            <time dateTime={review.createdAt.toISOString()} className="text-sm text-[var(--text-tertiary)]">
              {review.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" })}
            </time>
            {AUDIENCE[review.visibility] && (
              <span className="text-sm text-[var(--text-tertiary)]">{AUDIENCE[review.visibility]}</span>
            )}
          </div>
          {review.hasSpoilers ? (
            <details>
              <summary className="cursor-pointer text-sm font-medium">Has spoilers. Show it.</summary>
              <p className="mt-2 whitespace-pre-line max-w-prose">{review.body}</p>
            </details>
          ) : (
            <p className="whitespace-pre-line max-w-prose">{review.body}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
