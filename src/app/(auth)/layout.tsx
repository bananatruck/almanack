import type { ReactNode } from "react";
import Link from "next/link";
import { GoogleAvailable } from "@/components/people/google-button";
import { googleEnabled } from "@/lib/auth";

// Read when a page is asked for, so adding credentials does not need a rebuild.
export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <GoogleAvailable enabled={googleEnabled}>{children}</GoogleAvailable>
        <p className="mt-6 text-sm">
          <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
        </p>
      </div>
    </main>
  );
}
