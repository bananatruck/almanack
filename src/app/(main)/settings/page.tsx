import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteAccount, ProfileForm } from "@/components/people/settings-forms";
import { db } from "@/lib/db/client";
import { getProfile } from "@/lib/library";
import { requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const viewer = await requireViewer();
  const profile = await getProfile(db, viewer.username, viewer.id);
  if (!profile) notFound();
  return (
    <div className="space-y-12">
      <section>
        <h1 className="text-3xl font-bold mb-5">Settings</h1>
        <ProfileForm initial={{ name: profile.name, bio: profile.bio ?? "", isPublic: profile.isPublic }} />
      </section>
      <section>
        <h2 className="text-xl font-bold mb-2">Your data</h2>
        <p className="max-w-prose">
          <a href="/api/export" className="underline underline-offset-4">Download everything as JSON</a>. The{" "}
          <a href="/privacy" className="underline underline-offset-4">privacy page</a> says what is kept and why.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-bold mb-2">Delete account</h2>
        <p className="max-w-prose mb-4">This removes your profile, logs, ratings, reviews and lists straight away.</p>
        <DeleteAccount />
      </section>
    </div>
  );
}
