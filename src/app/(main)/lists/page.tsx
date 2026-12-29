import type { Metadata } from "next";
import ListForm from "@/components/lists/list-form";
import ListLinks from "@/components/lists/list-links";
import { db } from "@/lib/db/client";
import { listsOf } from "@/lib/library";
import { requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Lists" };

export default async function ListsPage() {
  const viewer = await requireViewer();
  const lists = await listsOf(db, viewer.id, viewer.id);
  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold mb-2">Your lists</h1>
        <ListLinks lists={lists} />
      </section>
      <section>
        <h2 className="text-xl font-bold mb-3">Start a list</h2>
        <ListForm />
      </section>
    </div>
  );
}
