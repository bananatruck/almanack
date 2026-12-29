"use client";

import { useState, useTransition } from "react";
import { BookmarkPlus, Check, Heart, ListPlus, Pencil } from "lucide-react";
import ListModal from "@/components/lists/list-modal";
import LogModal from "@/components/media/log-modal";
import RatingModal from "@/components/media/rating-modal";
import ReviewModal, { type OwnReview } from "@/components/media/review-modal";
import Button from "@/components/ui/button";
import StarRating from "@/components/ui/star-rating";
import { useToast } from "@/components/ui/toast";
import type { MediaType } from "@/config/constants";
import { toggleFavorite } from "@/lib/actions";

export interface MediaActionsProps {
  media: { externalId: string; title: string; type: MediaType; posterUrl: string | null };
  userRating: { id: string; score: number; isFavorite: boolean } | null;
  userLog: { id: string; status: string; startedAt: string | null; finishedAt: string | null; progress: number | null } | null;
  ownReview: OwnReview | null;
  lists: { id: string; title: string }[];
}

type Panel = "rate" | "log" | "review" | "list" | null;

export default function MediaActions({ media: full, userRating, userLog, ownReview, lists }: MediaActionsProps) {
  // Only what the panels need crosses to the browser again with each action.
  const media = { externalId: full.externalId, title: full.title, type: full.type, posterUrl: full.posterUrl };
  const { toast } = useToast();
  const [panel, setPanel] = useState<Panel>(null);
  const [pending, start] = useTransition();
  const close = () => setPanel(null);
  const isFavorite = userRating?.isFavorite ?? false;
  const score = userRating?.score ?? 0;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant={score ? "secondary" : "primary"} onClick={() => setPanel("rate")}>
          {score ? (
            <>
              <StarRating rating={score} size="sm" /> Rated {score}
            </>
          ) : (
            "Rate"
          )}
        </Button>
        <Button variant="secondary" onClick={() => setPanel("log")}>
          {userLog ? <Check size={16} /> : <BookmarkPlus size={16} />}
          <span className="capitalize">{userLog?.status ?? "Log"}</span>
        </Button>
        <Button variant="secondary" onClick={() => setPanel("review")}>
          <Pencil size={16} /> {ownReview ? "Edit review" : "Review"}
        </Button>
        <Button variant="secondary" onClick={() => setPanel("list")}>
          <ListPlus size={16} /> Add to list
        </Button>
        <Button
          variant="ghost"
          loading={pending}
          aria-pressed={isFavorite}
          onClick={() =>
            start(async () => {
              const result = await toggleFavorite({ externalId: media.externalId, type: media.type });
              if (!result.ok) toast(result.error, "error");
            })
          }
        >
          <Heart size={16} fill={isFavorite ? "currentColor" : "none"} /> Favourite
        </Button>
      </div>

      {/* Each panel mounts when opened, so it starts from what is saved now. */}
      {panel === "rate" && <RatingModal open onClose={close} media={media} existingRating={userRating} />}
      {panel === "log" && <LogModal open onClose={close} media={media} existingLog={userLog} />}
      {panel === "review" && <ReviewModal open onClose={close} media={media} existing={ownReview} />}
      {panel === "list" && <ListModal open onClose={close} media={media} lists={lists} />}
    </>
  );
}
