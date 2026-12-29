import { MEDIA_TYPE_LABELS, type MediaType } from "@/config/constants";
import { typeColor } from "@/lib/links";

interface BadgeProps {
  type: MediaType;
  size?: "sm" | "md";
  className?: string;
}

export default function Badge({ type, size = "sm", className = "" }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center font-semibold text-white
        rounded-[var(--radius-sm)]
        ${size === "sm" ? "px-1.5 py-0.5 text-xs" : "px-2 py-1 text-sm"}
        ${className}
      `}
      style={{ background: typeColor(type) }}
    >
      {MEDIA_TYPE_LABELS[type]}
    </span>
  );
}
