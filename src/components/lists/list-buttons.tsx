"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Button from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { deleteList, removeFromList } from "@/lib/actions";

export function RemoveEntry({ listId, itemId, title }: { listId: string; itemId: string; title: string }) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      aria-label={`Remove ${title}`}
      onClick={() =>
        start(async () => {
          const result = await removeFromList(listId, itemId);
          if (!result.ok) toast(result.error, "error");
        })
      }
    >
      Remove
    </Button>
  );
}

export function DeleteList({ listId }: { listId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={pending}
      onClick={() => {
        if (!confirm("Delete this list? The entries stay in your library.")) return;
        start(async () => {
          const result = await deleteList(listId);
          if (result.ok) router.push("/lists");
          else toast(result.error, "error");
        });
      }}
    >
      Delete list
    </Button>
  );
}
