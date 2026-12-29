import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What this Almanack server keeps about you, who can see it, and how to download or delete it.",
};

const H = "text-xl font-bold mt-10 mb-2";

export default function PrivacyPage() {
  return (
    <main className="max-w-2xl mx-auto px-5 py-12 space-y-3 [&_a]:underline [&_a]:underline-offset-4">
      <p><Link href="/">Back to Almanack</Link></p>
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p>Almanack is software anyone can run. This page covers what the software does. Whoever runs this server can read its database.</p>
      <h2 className={H}>What is kept</h2>
      <p>Your username, name, email, password (hashed), bio, logs, ratings, reviews, lists and who you follow. Each sign-in also keeps the IP address and browser name it came from. All of it stays until you delete it or your account, and sign-ins end after 30 days without use.</p>
      <h2 className={H}>Who can see it</h2>
      <p>Other signed-in people can see your profile, shelf, public reviews and public lists. A review can be limited to your followers or to you. A private profile hides everything from everyone else. Your email is never shown.</p>
      <h2 className={H}>Cookies</h2>
      <p>One cookie, <code>better-auth.session_token</code>, keeps you signed in. It is needed for the app to work and it is not used for tracking. There are no analytics.</p>
      <h2 className={H}>Other services</h2>
      <p>The server sends your search words to TMDB, AniList and Open Library to find titles. They see the server, not you. Covers are fetched by the server too. If you sign in with Google, Google knows you did.</p>
      <h2 className={H}>Your controls</h2>
      <p><Link href="/settings">Settings</Link> has a download of everything and a button that deletes your account and its data straight away.</p>
      <p>Questions about the software: <a href="https://github.com/bananatruck/almanack/issues">GitHub issues</a>. Issues are public.</p>
    </main>
  );
}
