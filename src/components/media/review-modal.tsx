"use client";

import { useState, useTransition } from "react";
import Button from "@/components/ui/button";
import Modal from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { ReviewVisibility } from "@/config/constants";
import { deleteReview, saveReview, type MediaRef } from "@/lib/actions";

export interface OwnReview {
  id: string;
  body: string;
  hasSpoilers: boolean;
  visibility: ReviewVisibility;
}

interface Props {
  open: boolean;
  onClose: () => void;
  media: MediaRef & { title: string };
  existing: OwnReview | null;
}

export default function ReviewModal({ open, onClose, media, existing }: Props) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [body, setBody] = useState(existing?.body ?? "");
  const [hasSpoilers, setHasSpoilers] = useState(existing?.hasSpoilers ?? false);
  const [visibility, setVisibility] = useState<ReviewVisibility>(existing?.visibility ?? "public");

  const run = (work: () => ReturnType<typeof deleteReview>, done: string) =>
    start(async () => {
      const result = await work();
      toast(result.ok ? done : result.error, result.ok ? "success" : "error");
      if (result.ok) onClose();
    });
  const ref = { externalId: media.externalId, type: media.type };

  return (
    <Modal open={open} onClose={onClose} title={`Review ${media.title}`}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => saveReview(ref, { body, hasSpoilers, visibility }), "Review saved");
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Your review
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={7}
            maxLength={10000}
            required
            className="field font-normal"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={hasSpoilers} onChange={(event) => setHasSpoilers(event.target.checked)} />
          Hide behind a spoiler warning
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Who can read it
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as ReviewVisibility)}
            className="field font-normal"
          >
            <option value="public">Everyone signed in</option>
            <option value="followers_only">People who follow you</option>
            <option value="private">Only you</option>
          </select>
        </label>
        <div className="flex gap-3 justify-end">
          {existing && (
            <Button
              variant="ghost"
              type="button"
              className="mr-auto text-[var(--color-error)]"
              loading={pending}
              onClick={() => run(() => deleteReview(existing.id), "Review deleted")}
            >
              Delete
            </Button>
          )}
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            Save review
          </Button>
        </div>
      </form>
    </Modal>
  );
}
