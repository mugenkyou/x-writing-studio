import { GITHUB, ISSUES, RELEASES, STORE_URL } from "@/lib/links";
import { DownloadButton } from "./DownloadButton";
import { StarButton } from "./StarButton";

const COLUMNS: [string, [string, string][]][] = [
  ["Product", [["Overview", "/"], ["Features", "/#product"], ["Interface", "/#interface"], ["Download", "/download"]]],
  ["Resources", [
    ["Support", "/support"],
    ["GitHub", GITHUB],
    ["Releases", RELEASES],
    ["Report an issue", ISSUES],
    ...(STORE_URL ? ([["Chrome Web Store", STORE_URL]] as [string, string][]) : []),
  ]],
  ["Legal", [["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"], ["License", "/license"]]],
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-black">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-8 border-b border-line py-20 md:py-28">
          <h2 className="display max-w-[11ch] text-5xl md:text-7xl">Finish the thought.</h2>
          <div className="flex flex-wrap gap-3">
            <DownloadButton />
            <StarButton />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-10 py-16 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <p className="flex items-center gap-2.5 font-medium">
              <img src="/mark-white.svg" width={28} height={28} alt="" />
              Write Only for X
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              A quieter place to write on X. Native composer, local drafts, no account.
            </p>
          </div>
          {COLUMNS.map(([heading, links]) => (
            <nav key={heading} aria-label={heading}>
              <h3 className="kicker text-muted">{heading}</h3>
              <ul className="mt-5 grid justify-items-start gap-3 text-sm">
                {links.map(([label, href]) => (
                  <li key={label}><a href={href} className="underline-sweep">{label}</a></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-line py-8 font-mono text-xs text-muted">
          <span>© 2026 mugenkyou · MIT License</span>
          <span>Independent extension. Not affiliated with X Corp.</span>
        </div>
      </div>
    </footer>
  );
}
