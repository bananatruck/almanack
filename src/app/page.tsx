import { redirect } from "next/navigation";
import { getViewer } from "@/lib/session";

export default async function RootPage() {
  redirect((await getViewer()) ? "/home" : "/login");
}
