import type { ReactNode } from "react";
import { useToyStore } from "@/lib/store";
import { THEMES } from "@/lib/themes";
import { Credit } from "./Credit";

/**
 * A full-screen state (404, error) in the current collection's look: its
 * ground, type, text colour, accent and radius. Says what happened, offers the
 * way back, and carries the credit.
 */
export function StateScreen({
  label,
  title,
  body,
  children,
}: {
  label: string;
  title: string;
  body: string;
  children: ReactNode;
}) {
  const theme = useToyStore((s) => s.theme);
  const t = THEMES[theme];
  return (
    <main
      className="flex min-h-dvh flex-col px-5 py-5 sm:px-8 sm:py-7"
      style={
        {
          background: `radial-gradient(120% 90% at 50% 18%, ${t.bg[0]} 0%, ${t.bg[1]} 72%)`,
          color: t.fg,
          fontFamily: t.font,
          "--mor-accent": t.accent,
        } as React.CSSProperties
      }
    >
      <a
        href="/"
        className="focus-ring self-start text-[15px] font-semibold tracking-[0.16em] uppercase sm:text-[17px]"
      >
        Merchant of Rocks
      </a>
      <div className="flex flex-1 flex-col justify-center py-12">
        <p className="text-[11px] tracking-[0.22em] uppercase" style={{ opacity: 0.7 }}>
          {label}
        </p>
        <h1 className="mt-3 max-w-[22ch] text-[28px] leading-[1.15] font-semibold text-balance sm:text-[36px]">
          {title}
        </h1>
        <p
          className="mt-3 max-w-[46ch] text-[15px] leading-[1.5] text-pretty"
          style={{ opacity: 0.78 }}
        >
          {body}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">{children}</div>
      </div>
      <div className="flex justify-end">
        <Credit color={t.fg} className="-mr-2 opacity-75" />
      </div>
    </main>
  );
}

/** The one solid button on a state screen, in the collection's accent and radius. */
export function StateButton({
  children,
  onClick,
  href,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const theme = useToyStore((s) => s.theme);
  const t = THEMES[theme];
  const cls =
    "focus-ring inline-flex min-h-11 items-center px-5 text-[12px] font-medium tracking-[0.12em] uppercase transition-transform duration-100 active:scale-[0.97]";
  const style = {
    background: t.accent,
    color: "#0b0b0d",
    borderRadius: `${Math.min(t.radius, 24)}px`,
  };
  if (href)
    return (
      <a href={href} className={cls} style={style}>
        {children}
      </a>
    );
  return (
    <button type="button" onClick={onClick} className={cls} style={style}>
      {children}
    </button>
  );
}

/** The quiet second action, drawn like the toy's glass chrome. */
export function StateLink({ children, href }: { children: ReactNode; href: string }) {
  const theme = useToyStore((s) => s.theme);
  const t = THEMES[theme];
  return (
    <a
      href={href}
      className="focus-ring inline-flex min-h-11 items-center px-5 text-[12px] font-medium tracking-[0.12em] uppercase transition-transform duration-100 active:scale-[0.97]"
      style={{
        color: t.fg,
        background: t.surface,
        border: `1px solid ${t.fg}1f`,
        borderRadius: `${Math.min(t.radius, 24)}px`,
      }}
    >
      {children}
    </a>
  );
}
