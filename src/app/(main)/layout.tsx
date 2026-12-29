import type { ReactNode } from "react";
import AppShell from "@/components/layout/app-shell";
import { requireViewer } from "@/lib/session";

export default async function MainLayout({ children }: { children: ReactNode }) {
  const viewer = await requireViewer();
  return (
    <AppShell username={viewer.username} displayName={viewer.name} avatarUrl={viewer.image}>
      {children}
    </AppShell>
  );
}
