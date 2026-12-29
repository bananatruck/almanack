"use client";

import { createContext, useContext, type ReactNode } from "react";
import Button from "@/components/ui/button";
import { signIn } from "@/lib/auth-client";

const Enabled = createContext(false);

export function GoogleAvailable({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <Enabled.Provider value={enabled}>{children}</Enabled.Provider>;
}

/** Shown only when the server has Google credentials. */
export default function GoogleButton() {
  if (!useContext(Enabled)) return null;
  return (
    <Button
      variant="secondary"
      className="w-full mt-4"
      onClick={() => signIn.social({ provider: "google", callbackURL: "/home" })}
    >
      Continue with Google
    </Button>
  );
}
