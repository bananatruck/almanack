"use client";

import { useState, useTransition } from "react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { updateProfile } from "@/lib/actions";
import { deleteUser } from "@/lib/auth-client";

export function ProfileForm({ initial }: { initial: { name: string; bio: string; isPublic: boolean } }) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [profile, setProfile] = useState(initial);
  return (
    <form
      className="flex flex-col gap-4 max-w-xl"
      onSubmit={(event) => {
        event.preventDefault();
        start(async () => {
          const result = await updateProfile(profile);
          toast(result.ok ? "Profile saved" : result.error, result.ok ? "success" : "error");
        });
      }}
    >
      <Input label="Display name" value={profile.name} maxLength={100} required onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        About you
        <textarea rows={3} maxLength={500} value={profile.bio} className="field font-normal" onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={!profile.isPublic} onChange={(e) => setProfile({ ...profile, isPublic: !e.target.checked })} />
        <span>
          Private profile. Nobody else can see your profile, shelf, reviews or lists, including people who follow you.
        </span>
      </label>
      <Button type="submit" loading={pending} className="self-start">
        Save profile
      </Button>
    </form>
  );
}

export function DeleteAccount() {
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-4 max-w-xl"
      onSubmit={(event) => {
        event.preventDefault();
        if (!confirm("Delete your account and everything in it? This cannot be undone.")) return;
        start(async () => {
          const result = await deleteUser(password ? { password } : {});
          if (result.error) toast(result.error.message ?? "The account was not deleted.", "error");
          else window.location.assign("/login");
        });
      }}
    >
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        helperText="Leave empty if you signed up with Google. You may need to sign in again first."
      />
      <Button type="submit" variant="danger" loading={pending} className="self-start">
        Delete my account
      </Button>
    </form>
  );
}
