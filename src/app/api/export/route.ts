import { db } from "@/lib/db/client";
import { exportFor } from "@/lib/library";
import { getViewer } from "@/lib/session";

export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return Response.json({ error: "Sign in first." }, { status: 401 });
  return Response.json(await exportFor(db, viewer.id), {
    headers: { "content-disposition": 'attachment; filename="almanack.json"', "cache-control": "private, no-store" },
  });
}
