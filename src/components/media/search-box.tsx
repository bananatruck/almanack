"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import MediaGrid from "@/components/media/media-grid";
import { SkeletonMediaGrid } from "@/components/ui/skeleton";
import { MEDIA_TYPE_LABELS, SEARCHABLE_TYPES } from "@/config/constants";
import type { MediaSearchResult } from "@/lib/providers/types";

type Answer = { for: string; results: MediaSearchResult[]; failed: boolean };

/** The search lives in the address, so Back and a shared link both keep it. */
export default function SearchBox() {
  const router = useRouter();
  const params = useSearchParams();
  const type = params.get("type") ?? "";
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const request = query.trim() ? new URLSearchParams({ q: query.trim(), ...(type && { type }) }).toString() : "";

  useEffect(() => {
    if (!request) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      router.replace(`/search?${request}`, { scroll: false });
      try {
        const response = await fetch(`/api/media/search?${request}`, { signal: stop.signal });
        const body = await response.json();
        setAnswer({ for: request, results: body.results ?? [], failed: !response.ok });
      } catch {
        if (!stop.signal.aborted) setAnswer({ for: request, results: [], failed: true });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [request, router]);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-5">Search</h1>
      <input
        type="search"
        aria-label="Title or author"
        placeholder="Title or author"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="field !text-lg !py-3"
        autoFocus
      />
      <div role="group" aria-label="Type" className="flex flex-wrap gap-1 my-4">
        {["", ...SEARCHABLE_TYPES].map((value) => (
          <button
            key={value}
            aria-pressed={type === value}
            onClick={() => {
              const next = new URLSearchParams({ ...(query.trim() && { q: query.trim() }), ...(value && { type: value }) });
              router.replace(`/search?${next}`, { scroll: false });
            }}
            className="px-3 py-1.5 rounded-[var(--radius-md)] font-medium cursor-pointer hover:bg-[var(--bg-tertiary)] aria-pressed:bg-[var(--accent-primary)] aria-pressed:text-white"
          >
            {value ? MEDIA_TYPE_LABELS[value as keyof typeof MEDIA_TYPE_LABELS] : "All"}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {!request ? (
          <p className="py-8 text-[var(--text-tertiary)]">Films and shows come from TMDB, anime and manga from AniList, books from Open Library.</p>
        ) : answer?.for !== request ? (
          <SkeletonMediaGrid count={10} />
        ) : answer.failed ? (
          <p className="py-8">That source did not answer. Try again in a minute.</p>
        ) : (
          <MediaGrid items={answer.results} />
        )}
      </div>
    </div>
  );
}
