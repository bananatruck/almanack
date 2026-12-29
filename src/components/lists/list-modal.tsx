"use client";

import Link from "next/link";
import { useTransition } from "react";
import Button from "@/components/ui/button";
import Modal from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { addToList, type MediaRef } from "@/lib/actions";

interface Props {
  open: boolean;
  onClose: () => void;
  media: MediaRef & { title: string };
  lists: { id: string; title: string }[];
}

export default function ListModal({ open, onClose, media, lists }: Props) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <Modal open={open} onClose={onClose} title="Add to list">
      {lists.length ? (
        <ul className="flex flex-col gap-2">
          {lists.map((list) => (
            <li key={list.id}>
              <Button
                variant="secondary"
                disabled={pending}
                className="w-full !justify-start"
                onClick={() =>
                  start(async () => {
                    const result = await addToList(list.id, { externalId: media.externalId, type: media.type });
                    toast(result.ok ? `Added to ${list.title}` : result.error, result.ok ? "success" : "error");
                    if (result.ok) onClose();
                  })
                }
              >
                {list.title}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p>You have no lists yet.</p>
      )}
      <p className="mt-4">
        <Link href="/lists" className="underline underline-offset-4">Start a new list</Link>
      </p>
    </Modal>
  );
}
