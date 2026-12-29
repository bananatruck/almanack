import { afterEach, describe, expect, it, vi } from "vitest";
import { getMediaDetails, searchMedia } from "@/lib/providers";

const answer = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
const manga = {
  id: 1, title: { romaji: "Kindred", english: null, native: null }, coverImage: {}, format: "MANGA",
  startDate: {}, description: null, averageScore: null,
};

describe("which source answers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("finds books in Open Library", async () => {
    const fetchSpy = vi.fn<(url: string) => Promise<Response>>(async () => answer({ docs: [{ key: "/works/OL1W", title: "Kindred" }] }));
    vi.stubGlobal("fetch", fetchSpy);
    expect(await searchMedia("kindred", "book")).toMatchObject([{ provider: "openlibrary", type: "book", externalId: "OL1W" }]);
    expect(String(fetchSpy.mock.calls[0][0])).toContain("openlibrary.org");
  });

  it("covers every supported source in one search, and survives one failing", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("themoviedb")) throw new Error("no key");
      if (url.includes("openlibrary")) return answer({ docs: [{ key: "/works/OL1W", title: "Kindred" }] });
      return answer({ data: { Page: { media: [manga] } } });
    });
    const types = new Set((await searchMedia("kindred")).map((r) => r.type));
    expect(types).toEqual(new Set(["book", "anime", "manga"]));
  });

  it("skips Open Library's -1, which means it has no cover", async () => {
    vi.stubGlobal("fetch", async () => answer({ title: "Kindred", covers: [-1] }));
    expect((await getMediaDetails("OL1W", "book"))!.posterUrl).toBeNull();
  });

  it("has nothing for a type without a source", async () => {
    expect(await searchMedia("zelda", "game")).toEqual([]);
    expect(await getMediaDetails("1", "game")).toBeNull();
  });
});
