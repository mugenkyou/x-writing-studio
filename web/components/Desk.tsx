"use client";
import { useState } from "react";
import { Reorder } from "framer-motion";
import { countWeightedChars, countWords, deriveTitle } from "@/lib/count";

/* The extension's window, rebuilt to match it: black sidebar, composer over the wallpaper. */

const SCENES = [
  ["tram", "Tram & Books"],
  ["bookshop", "Rainy Bookshop"],
  ["cornercafe", "Corner Café"],
  ["lakedesk", "Lakeside Desk"],
  ["teastudy", "Tea & Rain"],
  ["pixelroom", "Pixel Room"],
  ["amalfi", "Amalfi"],
  ["orbit", "Orbit"],
  ["signal", "Signal"],
  ["meadow", "Wildflower"],
  ["abyss", "Abyss"],
  ["night", "Original"],
  ["plain", "Black"],
] as const;

const DRAFTS = [
  "not every day needs to be productive",
  "the internet was a much smaller place once",
  "spent 3 hours fixing something tiny",
];
const THREAD = [
  "Most people don’t lack ideas. They open an app built to interrupt them.",
  "Change the room before you try to change your willpower.",
  "Write the post, save what matters, close the tab.",
];
const POSTS = ["why does every small project somehow become a big one", "what’s one website you visit almost every day?"];

const row = "block w-full truncate rounded px-2 py-1.5 text-left text-[13px] text-neutral-400 transition-[background-color,color,padding] hover:bg-neutral-900 hover:pl-3 hover:text-white";
const chip = "rounded px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white aria-pressed:bg-white aria-pressed:text-black";

export function Desk() {
  const [view, setView] = useState<"write" | "thread">("write");
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState(DRAFTS);
  const [armed, setArmed] = useState("");
  const [posts, setPosts] = useState(THREAD);
  const [scene, setScene] = useState<string>("tram");
  const [status, setStatus] = useState("Ready · Local only");
  const count = countWeightedChars(text);

  const open = (value: string) => { setText(value); setView("write"); setStatus("Restored into the composer"); };
  const save = () => {
    if (!text.trim()) return setStatus("Nothing to save yet");
    const title = deriveTitle(text);
    setDrafts((d) => [title, ...d.filter((t) => t !== title)].slice(0, 6));
    setStatus("Draft saved · Local only");
  };
  const remove = (title: string) => {
    if (armed !== title) return setArmed(title);
    setDrafts((d) => d.filter((t) => t !== title));
    setArmed("");
    setStatus("Draft deleted");
  };
  const move = (i: number, to: number) => {
    const next = [...posts];
    [next[i], next[to]] = [next[to], next[i]];
    setPosts(next);
  };

  return (
    <section id="interface" className="border-y border-line bg-black py-28 md:py-36">
      <div className="wrap">
        <h2 className="display text-4xl md:text-6xl">The interface, in your hands.</h2>
        <p className="mt-4 text-muted">Restore a draft, reorder a thread, change the room. Nothing you type leaves this page.</p>

        <div className="mt-12 flex flex-col border border-line md:min-h-[600px] md:flex-row">
          <aside className="flex shrink-0 flex-col gap-5 border-b border-line bg-black p-3 md:w-64 md:border-b-0 md:border-r">
            <p className="px-2 pt-1 text-sm font-semibold">𝕏 Writer</p>
            <button type="button" className="border border-line px-3 py-2 text-left text-sm font-medium transition-colors hover:border-neutral-500" onClick={() => { setText(""); setView("write"); setStatus("New post"); }}>
              New post
            </button>

            <div>
              <p className="flex justify-between px-2 pb-1 text-xs text-neutral-500"><span>Drafts</span><span>{drafts.length}</span></p>
              <ul>
                {drafts.map((d) => (
                  <li key={d} className="flex items-center gap-1">
                    <button type="button" className={row} onClick={() => open(d)}>{d}</button>
                    <button type="button" aria-label={armed === d ? `Confirm deleting draft: ${d}` : `Delete draft: ${d}`} className="shrink-0 rounded px-2 py-1 text-xs text-neutral-500 hover:bg-neutral-900 hover:text-white" onClick={() => remove(d)} onBlur={() => setArmed("")}>
                      {armed === d ? "Sure?" : "✕"}
                    </button>
                  </li>
                ))}
              </ul>
              {!drafts.length && <button type="button" className={row} onClick={() => setDrafts(DRAFTS)}>Bring the drafts back</button>}
            </div>

            <div>
              <p className="px-2 pb-1 text-xs text-neutral-500">Thread drafts</p>
              <button type="button" className={row} aria-pressed={view === "thread"} onClick={() => setView("thread")}>Change the room first</button>
            </div>

            <div>
              <p className="flex justify-between px-2 pb-1 text-xs text-neutral-500"><span>My posts</span><span>{POSTS.length}</span></p>
              {POSTS.map((p) => (
                <button key={p} type="button" className={row} onClick={() => open(p)}>{p}</button>
              ))}
            </div>
          </aside>

          <div
            className="flex min-h-[520px] min-w-0 flex-1 flex-col bg-black bg-cover bg-center"
            style={scene === "plain" ? undefined : { backgroundImage: `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)), url(/walls/${scene}.webp)` }}
          >
            <div className="flex flex-1 flex-col items-center justify-center p-4 md:p-10">
              <div className="w-full max-w-xl">
                {view === "write" ? (
                  <>
                    <label htmlFor="composer" className="mb-5 block text-center text-2xl">What’s on your mind today?</label>
                    <div className="rounded-2xl border border-white/10 bg-black/90 p-4">
                      <textarea id="composer" rows={4} value={text} onChange={(e) => { setText(e.target.value); setStatus("Writing · Local only"); }} placeholder="What’s happening?" className="w-full resize-none bg-transparent text-lg placeholder:text-neutral-500" />
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={save} className="rounded-full border border-neutral-700 px-4 py-1.5 text-sm transition-colors hover:border-white">Save draft</button>
                        <button type="button" onClick={() => setStatus("Posting happens on X itself")} className="rounded-full bg-neutral-300 px-4 py-1.5 text-sm font-semibold text-black transition-colors hover:bg-white">Post</button>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/90 px-4 py-2.5 text-xs text-neutral-400">
                      <span role="status">{status}</span>
                      <span className={count > 280 ? "text-white underline" : ""}>{count} / 280 · {countWords(text)} words</span>
                    </div>
                  </>
                ) : (
                  <Reorder.Group axis="y" values={posts} onReorder={setPosts} className="grid gap-2">
                    {posts.map((p, i) => (
                      <Reorder.Item key={p} value={p} whileDrag={{ scale: 1.02 }} className="cursor-grab select-none rounded-xl border border-white/10 bg-black/90 p-4 active:cursor-grabbing">
                        <div className="flex items-center justify-between text-xs text-neutral-500">
                          <span>{i + 1} / {posts.length} · {countWeightedChars(p)} / 280</span>
                          <span className="flex">
                            <button type="button" className="size-8 rounded hover:bg-neutral-800 hover:text-white disabled:opacity-25" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move post ${i + 1} up`}>↑</button>
                            <button type="button" className="size-8 rounded hover:bg-neutral-800 hover:text-white disabled:opacity-25" disabled={i === posts.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move post ${i + 1} down`}>↓</button>
                          </span>
                        </div>
                        <p className="mt-1 text-[15px]">{p}</p>
                      </Reorder.Item>
                    ))}
                  </Reorder.Group>
                )}
              </div>
            </div>
            <div role="group" aria-label="Background" className="flex flex-wrap justify-center gap-1 border-t border-white/10 bg-black/90 p-2">
              {SCENES.map(([id, name]) => (
                <button key={id} type="button" className={chip} aria-pressed={scene === id} onClick={() => setScene(id)}>{name}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
