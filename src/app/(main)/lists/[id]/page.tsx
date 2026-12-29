import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteList, RemoveEntry } from "@/components/lists/list-buttons";
import Badge from "@/components/ui/badge";
import Empty from "@/components/ui/empty";
import { db } from "@/lib/db/client";
import { getList } from "@/lib/library";
import { itemHref } from "@/lib/links";
import { requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "List" };

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireViewer();
  const list = z.uuid().safeParse(id).success ? await getList(db, id, viewer.id) : null;
  if (!list) notFound();
  const isOwn = list.ownerId === viewer.id;
  const Entries = list.isRanked ? "ol" : "ul";

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">{list.title}</h1>
          <p className="text-[var(--text-tertiary)]">
            By <Link href={`/profile/${list.username}`} className="underline underline-offset-4">{list.username}</Link>
            {list.isPublic ? "" : ". Only you can see it."}
          </p>
          {list.description && <p className="mt-2 max-w-prose">{list.description}</p>}
        </div>
        {isOwn && <DeleteList listId={list.id} />}
      </div>
      {list.items.length ? (
        <Entries className={`divide-y divide-[var(--border-secondary)] ${list.isRanked ? "list-decimal pl-8" : ""}`}>
          {list.items.map((item) => (
            <li key={item.id} className="py-3 pl-1">
              <div className="flex flex-wrap items-center gap-3">
                <Link href={itemHref(item)} className="font-semibold underline underline-offset-4">{item.title}</Link>
                <Badge type={item.type} className="mr-auto" />
                {isOwn && <RemoveEntry listId={list.id} itemId={item.id} title={item.title} />}
              </div>
            </li>
          ))}
        </Entries>
      ) : (
        <Empty>This list is empty. Open anything from search and press Add to list.</Empty>
      )}
    </div>
  );
}
