"use client";
import { useState } from "react";
import { GITHUB, ZIP } from "@/lib/links";
import { DownloadButton } from "./DownloadButton";
import { Magnetic } from "./Magnetic";

const STEPS = [
  ["Download", "Download the ZIP and unzip it somewhere you will keep it."],
  ["Turn on Developer mode", "Open chrome://extensions and flip the switch in the top right."],
  ["Load unpacked", "Choose the extension folder, then open or refresh x.com/home."],
];
const CLONE = `git clone ${GITHUB}.git`;

export function Install() {
  const [copied, setCopied] = useState("Copy");
  return (
    <section id="install" className="border-t border-line py-28 md:py-36">
      <div className="wrap">
        <h2 className="display text-5xl md:text-7xl">Three steps. Then write.</h2>
        <ol className="mt-16 grid gap-10 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="group border-t border-line pt-5">
              <span className="display block text-7xl text-muted/50 transition-colors group-hover:text-ink">{i + 1}</span>
              <h3 className="mt-6 text-lg font-medium">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-14 flex flex-wrap items-center gap-3">
          <DownloadButton />
          <Magnetic><a className="btn btn-line" href={ZIP}>Download ZIP</a></Magnetic>
          <Magnetic><a className="btn btn-line" href={GITHUB} target="_blank" rel="noopener noreferrer">View on GitHub</a></Magnetic>
        </div>
        <p className="mt-4 text-sm text-muted"><a href="/download" className="underline-sweep">Full installation and troubleshooting guide</a></p>
        <div className="mt-6 flex max-w-2xl items-center gap-4 border border-line bg-black py-2 pl-4 pr-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[13px]">{CLONE}</code>
          <button
            type="button"
            className="btn btn-line min-h-9! px-4!"
            onClick={() => navigator.clipboard.writeText(CLONE).then(() => setCopied("Copied"), () => setCopied("Select it"))}
          >
            <span aria-live="polite">{copied}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
