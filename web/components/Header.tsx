"use client";
import { useRef } from "react";
import { GITHUB } from "@/lib/links";
import { DownloadButton } from "./DownloadButton";
import { StarButton } from "./StarButton";

const NAV = [
  ["Product", "/#product"],
  ["How it works", "/#install"],
  ["Privacy", "/privacy"],
] as const;

export function Header() {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute("open");
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <a href="/" className="flex items-center gap-2.5 whitespace-nowrap text-[15px] font-medium">
          <img src="/mark-white.svg" width={28} height={28} alt="" />
          Write Only for X
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-8 text-sm text-muted md:flex">
          {NAV.map(([label, href]) => (
            <a key={href} href={href} className="underline-sweep hover:text-ink">{label}</a>
          ))}
        </nav>
        <div className="hidden gap-3 md:flex">
          <StarButton className="max-lg:hidden!" />
          <DownloadButton />
        </div>
        <details ref={menu} className="md:hidden" onKeyDown={(e) => e.key === "Escape" && close()}>
          <summary className="btn btn-line list-none [&::-webkit-details-marker]:hidden">Menu</summary>
          <nav
            aria-label="Mobile"
            className="absolute inset-x-0 top-16 grid gap-1 border-b border-line bg-bg px-5 pb-5 pt-2"
            onClick={(e) => (e.target as HTMLElement).closest("a") && close()}
          >
            {[...NAV, ["GitHub", GITHUB] as const].map(([label, href]) => (
              <a key={href} href={href} className="border-b border-line py-3 text-lg">{label}</a>
            ))}
            <DownloadButton className="mt-3" />
            <StarButton className="mt-2" />
          </nav>
        </details>
      </div>
    </header>
  );
}
