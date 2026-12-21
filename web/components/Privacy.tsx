"use client";
import { AsciiWake } from "./bencho/ascii-wake/AsciiWake";

const FACTS = [
  ["Storage", <>Drafts, threads, preferences and imported posts live in <code className="font-mono text-[0.85em]">chrome.storage.local</code>, separated by handle.</>],
  ["Account", "None. Nothing to sign up for, subscribe to or connect."],
  ["Network", "The extension makes no requests of its own. Text reaches X when you press Post."],
  ["Keys", "No developer tokens, no paid API."],
  ["Backups", "Export JSON or Markdown whenever you like. No cloud sync, no telemetry."],
] as const;

export function Privacy() {
  return (
    <section id="privacy" className="wrap py-28 md:py-40">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-24">
        <div>
          <h2 className="display text-5xl md:text-7xl">Your drafts stay in the box.</h2>
          {/* the block draws at a fixed 360×240; scaling keeps its pointer maths correct */}
          <div className="mono-blocks mt-10 h-[180px] w-[270px] sm:h-[240px] sm:w-[360px]">
            <div className="origin-top-left scale-75 sm:scale-100">
              <AsciiWake />
            </div>
          </div>
          <p className="mt-2 text-[13px] text-muted">Drag across the box. Press it.</p>
        </div>
        <div>
          <dl className="border-t border-line">
            {FACTS.map(([term, detail]) => (
              <div key={term} className="grid gap-1 border-b border-line py-6 sm:grid-cols-[9rem_1fr]">
                <dt className="kicker pt-1.5">{term}</dt>
                <dd className="leading-relaxed text-muted">{detail}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted">
            What it can’t change: X runs under its own policies, and may still load hidden feed content in the background while focus mode is on. Uninstalling the extension deletes its local data, so export a backup first.
          </p>
        </div>
      </div>
    </section>
  );
}
