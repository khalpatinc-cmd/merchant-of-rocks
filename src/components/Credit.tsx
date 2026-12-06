import { SITE } from "@/lib/site";

/**
 * The studio credit: "Khalpat Inc." in Khalpat DotMatrix at 13.64 px (a dot-grid
 * size), linking to khalpatinc.com. An ordinary link, so Back returns here.
 * The text is 14 px tall; padding makes the hit area 44 px.
 */
export function Credit({ color, className = "" }: { color: string; className?: string }) {
  return (
    <a
      href={SITE.credit.href}
      className={`font-dotmatrix credit-link focus-ring pointer-events-auto inline-flex min-h-11 items-center px-2 ${className}`}
      style={{ fontSize: "13.64px", lineHeight: 1, color }}
    >
      {SITE.credit.label}
    </a>
  );
}
