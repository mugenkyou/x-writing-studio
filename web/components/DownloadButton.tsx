import { STORE_URL, ZIP } from "@/lib/links";
import { Magnetic } from "./Magnetic";

function ChromeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <path d="M21.2 8H12M3.9 6.9l4.6 8M10.9 21.9l4.6-8" />
    </svg>
  );
}

export function DownloadButton({ tone = "solid", className = "" }: { tone?: "solid" | "light"; className?: string }) {
  return (
    <Magnetic className={className}>
      <a
        className={`btn btn-${tone} w-full`}
        href={STORE_URL || ZIP}
        {...(STORE_URL ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        <ChromeIcon />
        {STORE_URL ? "Add to Chrome" : "Download for Chrome"}
      </a>
    </Magnetic>
  );
}
