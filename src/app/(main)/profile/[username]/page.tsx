import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ListLinks from "@/components/lists/list-links";
import ReviewList from "@/components/media/review-list";
import Shelf from "@/components/media/shelf";
import FollowButton from "@/components/people/follow-button";
import Avatar from "@/components/ui/avatar";
import Empty from "@/components/ui/empty";
import { db } from "@/lib/db/client";
import { findReviews, getProfile, listsOf, shelfOf } from "@/lib/library";
import { requireViewer } from "@/lib/session";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).username };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const viewer = await requireViewer();
  // A private profile and one that does not exist look the same from outside.
  const profile = await getProfile(db, username, viewer.id);
  if (!profile) notFound();
  const [shelf, reviews, lists] = await Promise.all([
    shelfOf(db, profile.id, viewer.id),
    findReviews(db, viewer.id, { userId: profile.id }),
    listsOf(db, profile.id, viewer.id),
  ]);
  const favourites = shelf.filter((entry) => entry.isFavorite);

  return (
    <div className="space-y-12">
      <header className="flex flex-wrap items-center gap-5">
        <Avatar name={profile.name} size="xl" />
        <div className="mr-auto">
          <h1 className="text-3xl font-bold leading-tight">{profile.name}</h1>
          <p className="text-[var(--text-tertiary)]">
            {profile.username}, here since {profile.createdAt.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
          {profile.bio && <p className="mt-2 max-w-prose">{profile.bio}</p>}
          <p className="mt-2 text-sm">
            <strong>{profile.followers}</strong> {profile.followers === 1 ? "follower" : "followers"},{" "}
            <strong>{profile.following}</strong> following
          </p>
        </div>
        {profile.isOwn ? (
          <Link href="/settings" className="underline underline-offset-4">Edit profile</Link>
        ) : (
          <FollowButton userId={profile.id} following={profile.isFollowing} />
        )}
      </header>

      <section>
        <h2 className="text-xl font-bold mb-2">Shelf</h2>
        {shelf.length ? <Shelf entries={shelf} /> : <Empty>Nothing on the shelf yet.</Empty>}
      </section>
      {favourites.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-2">Favourites</h2>
          <Shelf entries={favourites} />
        </section>
      )}
      <section>
        <h2 className="text-xl font-bold">Reviews</h2>
        {reviews.length ? <ReviewList reviews={reviews} showItem /> : <Empty>No reviews yet.</Empty>}
      </section>
      <section>
        <h2 className="text-xl font-bold">Lists</h2>
        {lists.length ? <ListLinks lists={lists} /> : <Empty>No lists yet.</Empty>}
      </section>
    </div>
  );
}
