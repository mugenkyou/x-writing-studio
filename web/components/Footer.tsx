import { GITHUB, LICENSE, STORE_URL, ZIP } from "@/lib/links";
import { DownloadButton } from "./DownloadButton";

const COLUMNS: [string, [string, string][]][] = [
  ["Product", [["Overview", "#top"], ["Features", "#product"], ["Try it", "#showcase"], ["Installation", "#install"]]],
  ["Resources", [
    ["GitHub", GITHUB],
    ["Download ZIP", ZIP],
    ...(STORE_URL ? ([["Chrome Web Store", STORE_URL]] as [string, string][]) : []),
    ["Manual QA checklist", `${GITHUB}/blob/main/tests/MANUAL_QA.md`],
    ["Report an issue", `${GITHUB}/issues`],
  ]],
  ["Legal", [["MIT License", LICENSE], ["Privacy", "#privacy"], ["Bencho blocks (MIT)", "https://bencho.dev"]]],
];

export function Footer() {
  return (
    <footer className="bg-night text-paper">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-8 border-b border-night-line py-20 md:py-28">
          <h2 className="display max-w-[11ch] text-6xl md:text-8xl">Finish the thought.</h2>
          <DownloadButton tone="light" />
        </div>
        <div className="grid grid-cols-2 gap-10 py-16 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <p className="flex items-center gap-2.5 font-medium">
              <img src="/mark-white.svg" width={28} height={28} alt="" />
              Write Only for X
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-night-muted">
              A quieter place to write on X. Native composer, local drafts, no account.
            </p>
          </div>
          {COLUMNS.map(([heading, links]) => (
            <nav key={heading} aria-label={heading}>
              <h3 className="kicker text-night-muted">{heading}</h3>
              <ul className="mt-5 grid justify-items-start gap-3 text-sm">
                {links.map(([label, href]) => (
                  <li key={label}><a href={href} className="underline-sweep">{label}</a></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-night-line py-8 font-mono text-xs text-night-muted">
          <span>© 2026 mugenkyou · MIT License</span>
          <span>Independent extension. Not affiliated with X Corp.</span>
        </div>
      </div>
    </footer>
  );
}
