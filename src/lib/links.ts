import type { MediaType } from "@/config/constants";

type Stored = { type: MediaType; externalIds: Record<string, string | number> | null };

/** The page for a stored item. Each one keeps the id its source uses. */
export const itemHref = (item: Stored) => `/media/${item.type}/${encodeURIComponent(String(Object.values(item.externalIds ?? {})[0] ?? ""))}`;

export const typeColor = (type: MediaType) => `var(--color-${type.replace("_", "-")})`;
