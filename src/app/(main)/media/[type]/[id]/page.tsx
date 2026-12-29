import { notFound } from "next/navigation";
import { getMediaDetails } from "@/lib/providers";
import { findItem, findReviews, itemState, listsOf } from "@/lib/library";
import { requireViewer } from "@/lib/session";
import { db } from "@/lib/db/client";
import ReviewList from "@/components/media/review-list";
import Empty from "@/components/ui/empty";
import type { MediaType } from "@/config/constants";
import { MEDIA_TYPES } from "@/config/constants";
import MediaHero from "@/components/media/media-hero";
import MediaInfo from "@/components/media/media-info";

interface MediaDetailPageProps {
  params: Promise<{ type: string; id: string }>;
}

const validTypes = Object.values(MEDIA_TYPES);

export default async function MediaDetailPage({ params }: MediaDetailPageProps) {
  const { type, id } = await params;

  if (!validTypes.includes(type as MediaType)) {
    notFound();
  }

  const media = await getMediaDetails(id, type as MediaType);

  if (!media) {
    notFound();
  }

  const viewer = await requireViewer();
  const item = await findItem(db, media.provider, id, type as MediaType);
  const [state, reviews, lists] = await Promise.all([
    item ? itemState(db, item.id, viewer.id) : null,
    item ? findReviews(db, viewer.id, { mediaItemId: item.id }) : [],
    listsOf(db, viewer.id, viewer.id),
  ]);
  const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;
  const log = state?.log && { ...state.log, startedAt: day(state.log.startedAt), finishedAt: day(state.log.finishedAt) };

  return (
    <div>
      <MediaHero
        media={media}
        userRating={state?.rating ?? null}
        userLog={log ?? null}
        ownReview={reviews.find((review) => review.userId === viewer.id) ?? null}
        lists={lists.map(({ id, title }) => ({ id, title }))}
      />
      <MediaInfo media={media} stats={state?.stats ?? { average: null, count: 0 }} />
      <section className="mt-12">
        <h2 className="text-xl font-bold">Reviews</h2>
        {reviews.length ? <ReviewList reviews={reviews} /> : <Empty>No reviews yet. Yours can be the first.</Empty>}
      </section>
    </div>
  );
}

export async function generateMetadata({ params }: MediaDetailPageProps) {
  const { type, id } = await params;
  const media = await getMediaDetails(id, type as MediaType);

  if (!media) {
    return { title: "Not found" };
  }

  return {
    title: media.title,
    description: media.overview?.slice(0, 160) || `View ${media.title} on Almanack`,
  };
}
