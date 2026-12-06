import { ArrowUpRight } from "lucide-react";
import { SITE } from "@/lib/site";

/**
 * The studio credit: "Made by" in the collection's face, "Khalpat Inc." in
 * Khalpat DotMatrix at 13.64 px (a dot-grid size), and an arrow that says it
 * leads somewhere: khalpatinc.com, for more of the work. An ordinary link, so
 * Back returns here. Padding makes the hit area 44 px tall.
 */
export function Credit({ color, className = "" }: { color: string; className?: string }) {
  return (
    <a
      href={SITE.credit.href}
      className={`credit-link focus-ring pointer-events-auto inline-flex min-h-11 items-center gap-2 px-2 whitespace-nowrap ${className}`}
      style={{ color }}
    >
      <span className="text-[11px] tracking-[0.14em] uppercase" style={{ opacity: 0.72 }}>
        Made by
      </span>
      <span className="font-dotmatrix" style={{ fontSize: "13.64px", lineHeight: 1 }}>
        {SITE.credit.label}
      </span>
      <ArrowUpRight size={14} aria-hidden style={{ opacity: 0.72 }} />
    </a>
  );
}
