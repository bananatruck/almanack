"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { createList } from "@/lib/actions";

export default function ListForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [list, setList] = useState({ title: "", description: "", isRanked: false, isPublic: true });

  return (
    <form
      className="glass p-5 flex flex-col gap-4 max-w-xl"
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => {
          const result = await createList(list);
          if (result.ok) router.push(`/lists/${result.data}`);
          else toast(result.error, "error");
        });
      }}
    >
      <Input label="Title" value={list.title} maxLength={200} required onChange={(e) => setList({ ...list, title: e.target.value })} />
      <Input label="Description" value={list.description} maxLength={2000} onChange={(e) => setList({ ...list, description: e.target.value })} />
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={list.isRanked} onChange={(e) => setList({ ...list, isRanked: e.target.checked })} />
          Number the entries
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={!list.isPublic} onChange={(e) => setList({ ...list, isPublic: !e.target.checked })} />
          Only I can see it
        </label>
      </div>
      <Button type="submit" loading={pending} className="self-start">
        Create list
      </Button>
    </form>
  );
}
