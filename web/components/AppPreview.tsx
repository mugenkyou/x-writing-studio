"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { countWeightedChars, countWords, deriveTitle } from "@/lib/count";
import { Toggle } from "./bencho/liq-toggle/Toggle";

const START = "Good writing rarely starts with a feed telling you what to react to.";

/** A working miniature of the extension. Counts the way the extension does. */
export function AppPreview() {
  const [focus, setFocus] = useState(true);
  const [text, setText] = useState(START);
  const [drafts, setDrafts] = useState(["Notes on calm software"]);
  const count = countWeightedChars(text);
  const words = countWords(text);
  const over = count > 280;
  const save = () => {
    const title = deriveTitle(text);
    if (text.trim()) setDrafts((d) => [title, ...d.filter((t) => t !== title)].slice(0, 3));
  };

  return (
    <figure className="mt-14 md:mt-20">
      <div className="overflow-hidden rounded-xl border border-ink/15 bg-sheet shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]">
        <div className="paper-blocks flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <span className="font-mono text-xs text-muted">x.com/home</span>
          <span className="flex items-center gap-1">
            <span className="kicker whitespace-nowrap text-muted">Focus {focus ? "on" : "off"}</span>
            <span className="-my-2 scale-[0.65]">
              <Toggle on={focus} onChange={setFocus} label="Focus mode" />
            </span>
          </span>
        </div>
        <div className="flex min-h-[420px]">
          <aside className="hidden w-56 shrink-0 border-r border-line p-4 md:block">
            <p className="kicker mb-3 text-muted">Drafts</p>
            <ul className="grid gap-1">
              <AnimatePresence initial={false}>
                {drafts.map((t) => (
                  <motion.li key={t} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                    <button
                      type="button"
                      onClick={() => setText(t)}
                      className="block w-full truncate rounded-md px-2 py-2 text-left text-[13px] transition-[background-color,padding] hover:bg-paper hover:pl-3"
                    >
                      {t}
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col p-5 md:p-10">
            <label htmlFor="composer" className="kicker text-muted">What’s happening?</label>
            <textarea
              id="composer"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "s") {
                  e.preventDefault();
                  save();
                }
              }}
              className="mt-4 min-h-40 w-full flex-1 resize-none bg-transparent font-serif text-[26px] leading-snug md:text-[34px]"
              placeholder="Say the thing."
            />
            <div className="h-0.5 bg-line">
              <div
                className={`h-full transition-[width] ${over ? "bg-ember" : "bg-ink"}`}
                style={{ width: `${Math.min(100, (count / 280) * 100)}%` }}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className={`font-mono text-xs ${over ? "text-ember" : "text-muted"}`}>
                {count} / 280 · {words} words
              </span>
              <button type="button" onClick={save} className="btn btn-line min-h-9! px-4!">Save draft</button>
            </div>
          </div>
          <AnimatePresence initial={false}>
            {!focus && (
              <motion.aside
                aria-hidden="true"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "34%", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                className="shrink-0 overflow-hidden border-l border-line"
              >
                <div className="grid gap-5 p-4">
                  <p className="kicker text-muted">For you</p>
                  {[80, 55, 90, 70, 45].map((w) => (
                    <div key={w} className="grid gap-2">
                      <div className="h-2 w-16 max-w-full rounded bg-ink/25" />
                      <div className="h-2 rounded bg-ink/10" style={{ width: `${w}%` }} />
                      <div className="h-2 rounded bg-ink/10" />
                    </div>
                  ))}
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>
      <figcaption className="mt-3 text-[13px] text-muted">
        A working miniature. Type, save a draft, switch focus off. Nothing you type here leaves the page.
      </figcaption>
    </figure>
  );
}
