"use client";
import { useState } from "react";
import { AnimatePresence, Reorder, motion } from "framer-motion";
import { countWeightedChars } from "@/lib/count";
import { SlideConfirm } from "./bencho/slide-confirm/SlideConfirm";

const DRAFTS = [
  { title: "Notes on calm software", meta: "48 words" },
  { title: "Weekend launch reflection", meta: "31 words" },
  { title: "Three lessons from writing daily", meta: "64 words" },
];

function Drafts() {
  const [rows, setRows] = useState(DRAFTS);
  const [picked, setPicked] = useState(DRAFTS[0].title);
  const [status, setStatus] = useState("Pick a draft, then restore, copy or slide to delete.");
  return (
    <div>
      <ul className="border-t border-night-line">
        <AnimatePresence initial={false}>
          {rows.map((r) => (
            <motion.li key={r.title} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-b border-night-line">
              <button type="button" aria-pressed={picked === r.title} onClick={() => setPicked(r.title)} className="group flex w-full items-center justify-between gap-4 py-4 text-left">
                <span className="flex items-center gap-3">
                  <span className={`h-4 w-0.5 shrink-0 transition-colors ${picked === r.title ? "bg-ember-lit" : "bg-transparent group-hover:bg-night-muted"}`} />
                  <span className="transition-transform group-hover:translate-x-1">{r.title}</span>
                </span>
                <span className="shrink-0 font-mono text-xs text-night-muted">{r.meta}</span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-5">
        {rows.length ? (
          <>
            <button type="button" className="underline-sweep text-sm" onClick={() => setStatus(`“${picked}” loaded into the composer.`)}>Restore</button>
            <button
              type="button"
              className="underline-sweep text-sm"
              onClick={() => navigator.clipboard.writeText(picked).then(() => setStatus("Title copied."), () => setStatus("Your browser blocked the clipboard."))}
            >
              Copy
            </button>
            <SlideConfirm
              key={picked}
              width={220}
              label="Slide to delete"
              onConfirm={() => {
                const left = rows.filter((r) => r.title !== picked);
                setRows(left);
                setPicked(left[0]?.title ?? "");
                setStatus(`“${picked}” deleted.`);
              }}
            />
          </>
        ) : (
          <button type="button" className="underline-sweep text-sm" onClick={() => { setRows(DRAFTS); setPicked(DRAFTS[0].title); }}>Bring the drafts back</button>
        )}
      </div>
      <p role="status" className="mt-4 text-[13px] text-night-muted">{status}</p>
    </div>
  );
}

const POSTS = [
  "Most people don’t lack ideas. They open an app built to interrupt them.",
  "Change the room before you try to change your willpower.",
  "Write the post, save what matters, close the tab on your own terms.",
];

function Thread() {
  const [posts, setPosts] = useState(POSTS);
  const move = (i: number, to: number) => {
    const next = [...posts];
    [next[i], next[to]] = [next[to], next[i]];
    setPosts(next);
  };
  return (
    <Reorder.Group axis="y" values={posts} onReorder={setPosts} className="grid gap-2">
      {posts.map((p, i) => (
        <Reorder.Item
          key={p}
          value={p}
          whileDrag={{ scale: 1.03, boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}
          className="cursor-grab select-none rounded-lg border border-night-line bg-night-2 p-4 active:cursor-grabbing"
        >
          <div className="flex items-center justify-between font-mono text-xs text-night-muted">
            <span>⠿ {i + 1}/{posts.length} · {countWeightedChars(p)}/280</span>
            <span className="flex gap-1">
              <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move post ${i + 1} up`} className="size-8 rounded hover:bg-white/10 disabled:opacity-25">↑</button>
              <button type="button" disabled={i === posts.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move post ${i + 1} down`} className="size-8 rounded hover:bg-white/10 disabled:opacity-25">↓</button>
            </span>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed">{p}</p>
        </Reorder.Item>
      ))}
    </Reorder.Group>
  );
}

const HISTORY = [
  ["Published", "Why small tools outlast noisy dashboards"],
  ["Observed", "Notes on building without a build step"],
  ["Archived", "Late-night writing habits, 2023"],
  ["Published", "The case for a single switch"],
];

function History() {
  const [filter, setFilter] = useState("All");
  return (
    <div>
      <div className="flex flex-wrap gap-1">
        {["All", "Published", "Observed", "Archived"].map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className="relative rounded-md px-3 py-1.5 text-sm text-night-muted hover:text-paper aria-pressed:text-night">
            {filter === f && <motion.span layoutId="history-pill" className="absolute inset-0 rounded-md bg-paper" />}
            <span className="relative">{f}</span>
          </button>
        ))}
      </div>
      <ul className="mt-4 min-h-52">
        {HISTORY.filter(([k]) => filter === "All" || k === filter).map(([kind, title]) => (
          <motion.li layout key={title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-between gap-4 border-b border-night-line py-3.5 text-[15px]">
            {title}
            <span className="kicker shrink-0 self-center text-night-muted">{kind}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

const SCENES = [
  ["amalfi", "Amalfi"],
  ["meadow", "Wildflower"],
  ["orbit", "Orbit"],
  ["signal", "Signal"],
  ["abyss", "Abyss"],
  ["night", "Original"],
  ["charcoal", "Charcoal"],
  ["warm", "Warm Paper"],
];
const FLAT: Record<string, string> = { charcoal: "#1b1b19", warm: "#f3efe6" };
const fill = (id: string) => (FLAT[id] ? { backgroundColor: FLAT[id] } : { backgroundImage: `url(/${id}.jpg)` });

function Atmosphere() {
  const [[id, name], setScene] = useState(SCENES[0]);
  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-lg border border-night-line">
        <AnimatePresence initial={false}>
          <motion.div
            key={id}
            role="img"
            aria-label={`${name} background`}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 bg-cover bg-center"
            style={fill(id)}
          />
        </AnimatePresence>
        <p className={`absolute bottom-4 left-5 font-serif text-3xl ${id === "warm" ? "text-ink" : "text-white drop-shadow-md"}`}>{name}</p>
      </div>
      <div role="group" aria-label="Background" className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {SCENES.map((s) => (
          <button
            key={s[0]}
            type="button"
            aria-label={s[1]}
            title={s[1]}
            aria-pressed={s[0] === id}
            onClick={() => setScene(s)}
            className="aspect-square rounded-md border border-night-line bg-cover bg-center opacity-60 transition hover:-translate-y-1 hover:opacity-100 aria-pressed:opacity-100 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-ember-lit"
            style={fill(s[0])}
          />
        ))}
      </div>
    </div>
  );
}

function Block({ title, hint, className, children }: { title: string; hint: string; className: string; children: React.ReactNode }) {
  return (
    <div className={`min-w-0 border-t border-night-muted/50 pt-6 ${className}`}>
      <h3 className="font-serif text-3xl">{title}</h3>
      <p className="mb-6 mt-1 text-sm text-night-muted">{hint}</p>
      {children}
    </div>
  );
}

export function Showcase() {
  return (
    <section id="showcase" className="night-blocks bg-night py-28 text-paper md:py-36">
      <div className="wrap">
        <h2 className="display max-w-3xl text-5xl md:text-7xl">Put your hands on it before you install it.</h2>
        <div className="mt-16 grid gap-x-16 gap-y-20 lg:grid-cols-12">
          <Block title="Draft library" hint="Deleting takes a deliberate slide." className="lg:col-span-7"><Drafts /></Block>
          <Block title="Thread studio" hint="Drag a post, or use the arrows." className="lg:col-span-5"><Thread /></Block>
          <Block title="Atmosphere" hint="Illustrated scenes and two plain surfaces." className="lg:col-span-7"><Atmosphere /></Block>
          <Block title="Post history" hint="Sample entries. Yours stay in your browser." className="lg:col-span-5"><History /></Block>
        </div>
      </div>
    </section>
  );
}
