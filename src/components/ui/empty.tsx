import type { ReactNode } from "react";

export default function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-[var(--text-tertiary)] max-w-prose">{children}</p>;
}
