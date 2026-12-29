import { NextRequest, NextResponse } from "next/server";
import { SEARCHABLE_TYPES } from "@/config/constants";
import { searchMedia } from "@/lib/providers";
import { getViewer } from "@/lib/session";

export async function GET(request: NextRequest) {
  // The proxy only checks that a cookie exists. This spends the server's API key.
  if (!(await getViewer())) return NextResponse.json({ error: "Sign in first.", results: [] }, { status: 401 });

  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 200);
  const type = SEARCHABLE_TYPES.find((known) => known === request.nextUrl.searchParams.get("type"));
  if (!query) return NextResponse.json({ results: [] });

  try {
    return NextResponse.json({ results: await searchMedia(query, type) });
  } catch (error) {
    console.error("Search failed:", error);
    return NextResponse.json({ error: "Search failed", results: [] }, { status: 502 });
  }
}
