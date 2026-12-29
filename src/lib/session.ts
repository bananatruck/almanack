import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

/** The signed-in person, or null. Asked once per request. */
export const getViewer = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

export async function requireViewer() {
  return (await getViewer()) ?? redirect("/login");
}
