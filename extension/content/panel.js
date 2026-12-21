// Keep local notes outside X's DOM and give each account its own isolated library.
const host = document.createElement("div");
const panel = host.attachShadow({ mode: "closed" });
const get = (selector) => panel.querySelector(selector);
const store = chrome.storage.local;
const wide = matchMedia("(min-width: 1060px)");

let account = "";
let items = {};
let expanded = wide.matches;
let editing = null;
let loaded = false;
let focusEnabled = true;
let preferences = WO.normalizePreferences();
let libraryFilter = "all"; // "all" | "drafts" | "threadDrafts" | "published" | "observed" | "archived"
let sceneMain = null;
let visibleThreads = 50;
let sortedRows = [];
let libraryChanged = true;
let libraryFrame = null;

const paths = {
  sidebar: "M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4ZM9 4V20",
  pen: "M14 4H6Q3 4 3 7V18Q3 21 6 21H17Q20 21 20 18V10M10 14L11 10L19 2L22 5L14 13Z",
  save: "M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17L5 22Z",
  search: "M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M16 16L22 22",
  down: "M6 9L12 15L18 9",
  archive: "M3 4H21V9H3ZM5 9V20H19V9M10 13H14",
  profile: "M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21V19Q4 14 12 14T20 19V21",
  picture:
    "M3 3H21V21H3ZM3 17L9 11L14 16L17 13L21 17M16 7A1.5 1.5 0 1 0 16 10A1.5 1.5 0 1 0 16 7",
  copy: "M8 8H21V21H8ZM4 16H3V3H16V4",
  close: "M6 6L18 18M18 6L6 18",
  list: "M8 6H21M8 12H21M8 18H21M3 6H4M3 12H4M3 18H4",
  thread: "M6 4V20M10 6H20M10 12H18M10 18H16M6 6H10M6 12H10M6 18H10",
  chart: "M4 20V14M10 20V8M16 20V11M22 20H2",
  sliders: "M4 6H20M4 12H20M4 18H20M8 4V8M16 10V14M11 16V20",
  download: "M12 3V15M7 10L12 15L17 10M4 20H20",
  upload: "M12 15V3M7 8L12 3L17 8M4 20H20",
  keyboard: "M3 6H21V18H3ZM7 10H8M12 10H13M17 10H18M7 14H17",
  timer: "M12 7V12L15 14M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12",
  power: "M12 3V12M6.8 6.5A8 8 0 1 0 17.2 6.5",
  plus: "M12 5V19M5 12H19",
  trash: "M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7",
  up: "M6 15L12 9L18 15",
  star: "M12 3L14.8 8.8L21 9.7L16.5 14.1L17.6 20.3L12 17.4L6.4 20.3L7.5 14.1L3 9.7L9.2 8.8Z",
};

function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
    (paths[name] || "") +
    '"/></svg>'
  );
}

panel.innerHTML = `
<style>
:host {
  all: initial;
  color-scheme: dark;
  --bg: #000000;
  --bg-elev: #0e0e0e;
  --bg-hover: rgba(255, 255, 255, 0.08);
  --bg-active: rgba(255, 255, 255, 0.12);
  --ink: #ffffff;
  --ink-muted: #a3a3a3;
  --ink-soft: #737373;
  --border: rgba(255, 255, 255, 0.12);
  --border-strong: rgba(255, 255, 255, 0.24);
  --accent: #ffffff;
  --accent-ink: #000000;
  --danger: #f87171;
  --ok: #4ade80;
  --shadow: 0 18px 50px rgba(0, 0, 0, 0.75);
  font: 13.5px/1.45 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--ink);
}
:host([data-theme="light"]) {
  color-scheme: light;
  --bg: #f7f4ee;
  --bg-elev: #fffdf9;
  --bg-hover: rgba(30, 27, 24, 0.06);
  --bg-active: rgba(186, 122, 34, 0.12);
  --ink: #1e1b18;
  --ink-muted: #665e54;
  --ink-soft: #877f75;
  --border: rgba(30, 27, 24, 0.11);
  --border-strong: rgba(30, 27, 24, 0.22);
  --accent: #b8761c;
  --accent-ink: #fffdf9;
  --danger: #b8423b;
  --ok: #2e7d51;
  --shadow: 0 18px 50px rgba(30, 27, 24, 0.18);
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
svg { width: 16px; height: 16px; flex: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; fill: none; }
button, a, input, textarea, select { font: inherit; color: inherit; background: transparent; border: none; }
button, a { display: flex; align-items: center; text-align: left; gap: 8px; padding: 7px 10px; border-radius: 9px; cursor: pointer; text-decoration: none; transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease; }
button:hover, a:hover { background: var(--bg-hover); color: var(--ink); }
button:focus-visible, a:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
button:disabled { opacity: 0.45; cursor: default; }

aside, .floating-open { position: fixed; z-index: 50; }
:host([data-loading]) :is(aside, #open) { z-index: 2147483647; }

#scrim {
  position: fixed; inset: 0; z-index: 40;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(2px);
  opacity: 0; pointer-events: none;
  transition: opacity 200ms ease;
}
#scrim.show { opacity: 1; pointer-events: auto; }
@media (min-width: 1060px) { #scrim { display: none !important; } }

.floating-open {
  top: 12px; left: 12px; padding: 8px 10px; border-radius: 999px;
  background: rgba(0, 0, 0, 0.88);
  border: 1px solid var(--border-strong);
  backdrop-filter: blur(12px);
  box-shadow: var(--shadow); color: var(--ink);
  transition: opacity 180ms ease, transform 200ms ease;
}
:host([data-theme="light"]) .floating-open { background: rgba(252, 250, 245, 0.92); }
#open[inert] { opacity: 0; transform: translateX(-16px); pointer-events: none; }

aside {
  inset: 0 auto 0 0;
  width: min(var(--wo-width, 270px), 86vw);
  max-width: 340px;
  background: var(--bg);
  border-right: 1px solid var(--border);
  display: flex; flex-direction: column;
  padding: 10px 8px 8px;
  color: var(--ink-muted);
  transition: transform 240ms cubic-bezier(.2, .8, .2, 1), visibility 240ms;
}
aside[inert] { transform: translateX(-102%); visibility: hidden; }
@media (prefers-reduced-motion: reduce) {
  aside, #open { transition: none !important; }
}

#resize { position: absolute; right: -5px; top: 0; width: 10px; height: 100%; cursor: col-resize; touch-action: none; }
#resize:is(:hover, :focus-visible, :active)::after { content: ""; position: absolute; inset: 0 4px; background: var(--accent); opacity: 0.7; }

aside header { display: flex; align-items: center; gap: 3px; margin-bottom: 10px; }
aside header button { padding: 7px; }
#brand { margin-right: auto; color: var(--ink); font-size: 15px; font-weight: 600; letter-spacing: -0.02em; gap: 6px; padding: 6px 8px; }
#brand .brand-mark { width: 16px; height: 16px; fill: currentColor; stroke: none; color: var(--ink); }
#brand svg:last-child { width: 13px; color: var(--ink-muted); }

/* Focus mode sliding toggle switch */
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.switch {
  position: relative;
  display: inline-flex; align-items: center;
  width: 34px; height: 20px; padding: 2px !important;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: #1a1a1a;
  flex: none;
  transition: background-color 180ms ease, border-color 180ms ease;
}
.switch .dot {
  width: 14px; height: 14px; border-radius: 999px;
  background: #737373;
  transition: transform 200ms cubic-bezier(.22, 1, .36, 1), background-color 180ms ease;
}
.switch[aria-checked="true"] {
  background: #ffffff; border-color: #ffffff;
}
.switch[aria-checked="true"] .dot {
  transform: translateX(14px);
  background: #000000;
}
:host([data-theme="light"]) .switch { background: #e5e2dc; border-color: rgba(30, 27, 24, 0.25); }
:host([data-theme="light"]) .switch[aria-checked="true"] { background: #1e1b18; border-color: #1e1b18; }
:host([data-theme="light"]) .switch[aria-checked="true"] .dot { background: #ffffff; }

/* Search & filter pills */
.search-box {
  display: flex; align-items: center; gap: 6px;
  background: var(--bg-elev); border: 1px solid var(--border);
  padding: 6px 10px; border-radius: 10px; margin: 0 2px 8px;
}
.search-box:focus-within { border-color: var(--accent); }
.search-box input { width: 100%; min-width: 0; color: var(--ink); font-size: 13px; }
.search-box input::placeholder { color: var(--ink-soft); }
.search-box input:focus-visible { outline: none; }

.filter-pills { display: flex; flex-wrap: wrap; gap: 4px; margin: 0 2px 8px; }
.filter-pills button {
  padding: 3px 8px; border-radius: 999px; font-size: 11.5px;
  border: 1px solid var(--border); color: var(--ink-muted); gap: 4px;
}
.filter-pills button[aria-pressed="true"] {
  background: var(--bg-active); border-color: rgba(255, 255, 255, 0.28); color: var(--ink);
}

.primary-action {
  background: var(--bg-elev); border: 1px solid var(--border);
  color: var(--ink); font-weight: 550; margin-bottom: 4px;
}
.primary-action:hover { border-color: var(--border-strong); background: var(--bg-hover); }

#timer-chip {
  justify-content: space-between; margin: 4px 2px 2px;
  background: var(--bg-active); border: 1px solid rgba(255, 255, 255, 0.24);
  color: var(--ink); font-size: 12px; font-variant-numeric: tabular-nums; padding: 5px 10px;
}

aside section { overflow: auto; flex: 1; scrollbar-width: thin; scrollbar-color: var(--border-strong) transparent; padding-right: 2px; }
aside h3 { font: 600 11px/1.2 system-ui, sans-serif; letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink-soft); margin: 16px 0 4px; display: flex; align-items: center; justify-content: space-between; }
aside h3 button { padding: 4px 6px; gap: 5px; font: inherit; color: inherit; width: auto; }
aside h3 svg { width: 12px; height: 12px; }
aside h3 button[aria-expanded="false"] svg { transform: rotate(-90deg); }
aside h3 .count { font-weight: 500; opacity: 0.8; margin-right: 6px; font-variant-numeric: tabular-nums; }
aside p.empty { font-size: 12.5px; color: var(--ink-soft); line-height: 1.5; margin: 4px 8px 8px; }
aside section button, aside section a { width: 100%; }
.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.draft-row { display: flex; align-items: center; border-radius: 9px; }
.draft-row > button:first-child { flex: 1; min-width: 0; padding: 6px 8px; }
.draft-row .action { width: auto; padding: 5px; opacity: 0.65; }
.draft-row .action svg { width: 14px; height: 14px; }
.draft-row .action:hover, .draft-row .action:focus-visible { opacity: 1; }
.draft-row .action.confirm-danger { color: var(--danger); font-size: 11.5px; font-weight: 600; opacity: 1; padding: 4px 6px; }
.draft-row.active { background: var(--bg-active); color: var(--ink); }
@media (hover: hover) {
  .draft-row:not(:hover, :focus-within) .action:not(.confirm-danger) { opacity: 0; }
}
.post-link { padding: 6px 8px; font-size: 13px; color: var(--ink-muted); justify-content: space-between; }
.post-link[aria-current], #profile[aria-current] { background: var(--bg-active); color: var(--ink); }
.post-link .src-dot { width: 6px; height: 6px; border-radius: 999px; flex: none; background: var(--ink-soft); opacity: 0.6; }
.post-link .src-dot[data-src="published"] { background: var(--ok); opacity: 1; }
.post-link .src-dot[data-src="archived"] { background: var(--accent); opacity: 0.75; }

.sidebar-footer {
  border-top: 1px solid var(--border);
  padding-top: 6px; margin-top: 4px;
  display: flex; align-items: center; justify-content: space-between; gap: 4px;
}
.sidebar-footer button { padding: 6px 8px; font-size: 12px; color: var(--ink-muted); }
.sidebar-star {
  justify-content: center; gap: 6px; margin-top: 2px; padding: 5px 8px;
  font-size: 11.5px; color: var(--ink-soft); border-radius: 8px;
}
.sidebar-star svg { width: 13px; height: 13px; }
.sidebar-star:hover { color: var(--ink); background: var(--bg-hover); }

/* Popover menu */
#options {
  position: fixed; inset: 48px auto auto 10px; margin: 0; padding: 6px; width: 224px;
  background: var(--bg-elev); color: var(--ink);
  border: 1px solid var(--border-strong); border-radius: 14px;
  box-shadow: var(--shadow);
}
#options > * { width: 100%; font-size: 13px; padding: 7px 10px; }
#options hr { border: 0; border-top: 1px solid var(--border); margin: 5px 4px; }
#options .danger { color: var(--danger); }

/* Dialogs */
dialog {
  background: var(--bg-elev); color: var(--ink);
  border: 1px solid var(--border-strong); border-radius: 18px;
  box-shadow: var(--shadow); padding: 0;
  width: min(900px, 94vw); max-height: 88dvh;
  overflow: hidden;
}
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgba(0, 0, 0, 0.56); backdrop-filter: blur(4px); }
.dlg-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 18px; border-bottom: 1px solid var(--border);
}
.dlg-head h2 { margin: 0; font-size: 15.5px; font-weight: 600; letter-spacing: -0.015em; }
.dlg-tabs { display: flex; align-items: center; gap: 2px; padding: 8px 14px; border-bottom: 1px solid var(--border); overflow-x: auto; }
.dlg-tabs button { padding: 6px 11px; font-size: 12.5px; color: var(--ink-muted); border-radius: 8px; white-space: nowrap; }
.dlg-tabs button[aria-selected="true"] { background: var(--bg-active); color: var(--ink); font-weight: 550; }
.dlg-body { padding: 16px 18px; overflow: auto; flex: 1; }

/* Gallery */
#gallery { width: min(820px, 94vw); }
#choices { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 16px 18px; overflow: auto; }
#choices button { display: block; padding: 6px; text-align: center; font-size: 12.5px; border: 1px solid var(--border); border-radius: 12px; }
#choices button[aria-pressed="true"] { border-color: var(--accent); background: var(--bg-active); color: var(--ink); }
#choices span.preview { display: block; aspect-ratio: 16/10; background: #181818 center/cover; border-radius: 8px; margin-bottom: 6px; border: 1px solid var(--border); }
@media (max-width: 640px) { #choices { grid-template-columns: repeat(2, 1fr); } }

/* Studio layouts */
.split { display: grid; grid-template-columns: 270px 1fr; gap: 16px; min-height: 440px; }
@media (max-width: 720px) { .split { grid-template-columns: 1fr; min-height: 0; } }
.pane-list { display: flex; flex-direction: column; gap: 6px; border-right: 1px solid var(--border); padding-right: 12px; max-height: 58dvh; overflow: auto; }
@media (max-width: 720px) { .pane-list { border-right: 0; border-bottom: 1px solid var(--border); padding-right: 0; padding-bottom: 12px; max-height: 220px; } }
.list-item {
  display: flex; flex-direction: column; align-items: flex-start; gap: 3px;
  padding: 9px 10px; border-radius: 10px; border: 1px solid transparent;
  width: 100%;
}
.list-item[aria-selected="true"] { background: var(--bg-active); border-color: rgba(255, 255, 255, 0.26); }
.list-item .title { font-size: 13px; font-weight: 550; color: var(--ink); width: 100%; }
.list-item .meta { font-size: 11.5px; color: var(--ink-soft); width: 100%; display: flex; justify-content: space-between; gap: 8px; }
.list-item .preview { font-size: 12px; color: var(--ink-muted); width: 100%; }

.editor-col { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.field-input, .field-textarea, .field-select {
  width: 100%; background: var(--bg); color: var(--ink);
  border: 1px solid var(--border); border-radius: 10px;
  padding: 9px 12px; font-size: 13.5px;
}
.field-input:focus, .field-textarea:focus, .field-select:focus { border-color: var(--accent); outline: none; }
.field-textarea { resize: vertical; min-height: 200px; line-height: 1.55; }
.row-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.btn {
  padding: 6px 12px; border-radius: 9px; font-size: 12.5px; font-weight: 500;
  border: 1px solid var(--border); color: var(--ink); width: auto;
}
.btn:hover { border-color: var(--border-strong); background: var(--bg-hover); }
.btn-accent { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 600; }
.btn-accent:hover { filter: brightness(1.06); background: var(--accent); color: var(--accent-ink); }
.btn-danger { color: var(--danger); border-color: rgba(224, 108, 101, 0.35); }
.btn-danger:hover { background: rgba(224, 108, 101, 0.12); color: var(--danger); }
.muted { color: var(--ink-muted); font-size: 12px; }
.soft { color: var(--ink-soft); font-size: 12px; }
.badge { display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 999px; font-size: 11px; border: 1px solid var(--border); color: var(--ink-muted); }
.badge.ok { border-color: rgba(119, 178, 140, 0.45); color: var(--ok); }
.badge.warn { border-color: rgba(255, 255, 255, 0.35); color: var(--ink); }
.badge.danger { border-color: rgba(224, 108, 101, 0.45); color: var(--danger); }

/* Thread blocks */
.thread-post {
  background: var(--bg); border: 1px solid var(--border);
  border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px;
}
.thread-post header { display: flex; align-items: center; justify-content: space-between; margin: 0; gap: 8px; }
.thread-post textarea { min-height: 82px; padding: 8px 10px; background: var(--bg-elev); }

/* Dashboard */
.dash-head {
  display: flex; align-items: flex-end; justify-content: space-between;
  flex-wrap: wrap; gap: 12px;
  padding-bottom: 16px; margin-bottom: 18px;
  border-bottom: 1px solid var(--border);
}
.dash-title {
  margin: 0; font-size: 20px; font-weight: 600;
  letter-spacing: -0.025em; color: var(--ink);
}
.dash-sub { margin: 4px 0 0; font-size: 13px; color: var(--ink-muted); }
.dash-head-meta { display: flex; align-items: center; gap: 10px; }
.dash-range {
  font-size: 12px; color: var(--ink-soft);
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.dash-refresh { padding: 5px 11px; font-size: 12px; }

.dash-primary-grid {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px; margin-bottom: 12px;
}
@media (max-width: 600px) { .dash-primary-grid { grid-template-columns: 1fr; } }
.stat-card {
  background: var(--bg); border: 1px solid var(--border);
  border-radius: 10px; padding: 14px 16px;
}
.stat-card.primary { padding: 16px 18px; }
.stat-card .num {
  font-size: 32px; font-weight: 600; line-height: 1.08;
  color: var(--ink); letter-spacing: -0.03em; font-variant-numeric: tabular-nums;
}
.stat-card .lbl { font-size: 12.5px; color: var(--ink-muted); margin-top: 6px; font-weight: 500; }
.stat-card .sub { font-size: 11.5px; color: var(--ink-soft); margin-top: 2px; }

.dash-secondary-strip {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  border: 1px solid var(--border); border-radius: 10px;
  background: var(--bg); margin-bottom: 16px; overflow: hidden;
}
@media (max-width: 600px) { .dash-secondary-strip { grid-template-columns: 1fr; } }
.dash-mini-stat {
  padding: 12px 16px;
  border-right: 1px solid var(--border);
}
.dash-mini-stat:last-child { border-right: 0; }
@media (max-width: 600px) {
  .dash-mini-stat { border-right: 0; border-bottom: 1px solid var(--border); }
  .dash-mini-stat:last-child { border-bottom: 0; }
}
.mini-num {
  font-size: 20px; font-weight: 600; line-height: 1.15;
  color: var(--ink); letter-spacing: -0.02em; font-variant-numeric: tabular-nums;
}
.mini-lbl { font-size: 12px; color: var(--ink-muted); margin-top: 3px; }
.mini-hint { font-size: 11px; color: var(--ink-soft); margin-top: 1px; }

.dash-goal {
  padding: 12px 14px; margin-bottom: 16px;
  border: 1px solid var(--border); border-radius: 10px; background: var(--bg);
}
.dash-goal-head {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 12px; color: var(--ink-muted);
}
.dash-goal-nums { color: var(--ink); font-variant-numeric: tabular-nums; font-weight: 500; }

.dash-section-title {
  margin: 0; font-size: 11.5px; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-soft);
}
.dash-chart-card {
  border: 1px solid var(--border); border-radius: 10px;
  background: var(--bg); padding: 16px; margin-bottom: 20px;
}
.dash-chart-top {
  display: flex; align-items: center; justify-content: space-between;
  flex-wrap: wrap; gap: 8px; margin-bottom: 6px;
}
.dash-legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 11.5px; color: var(--ink-muted); }
.dash-legend-item { display: inline-flex; align-items: center; gap: 6px; }
.dash-dot { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
.dash-dot.draft { background: var(--ink); opacity: 0.85; }
.dash-dot.pub { background: var(--ok); }
.dash-chart-readout {
  font-size: 12.5px; color: var(--ink-muted); margin-bottom: 14px;
  min-height: 18px; font-variant-numeric: tabular-nums;
}
.dash-bars {
  display: grid; grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 6px; height: 108px; align-items: end;
  border-bottom: 1px solid var(--border-strong);
  padding-top: 8px;
  background: linear-gradient(to bottom, transparent 49%, var(--border) 50%, transparent 51%);
}
.dash-bar-col {
  display: flex; align-items: flex-end; justify-content: center;
  height: 100%; padding: 0 1px; border-radius: 4px 4px 0 0;
  background: transparent;
}
.dash-bar-col:hover, .dash-bar-col:focus-visible {
  background: var(--bg-hover); outline-offset: 0;
}
.dash-bar-stack {
  width: 100%; max-width: 24px; height: 100%;
  display: flex; flex-direction: column; justify-content: flex-end; gap: 2px;
}
.dash-seg { display: block; width: 100%; border-radius: 2px 2px 0 0; }
.dash-seg.draft { background: var(--ink); opacity: 0.85; }
.dash-seg.pub { background: var(--ok); }
.dash-seg.zero { height: 2px; background: var(--border-strong); opacity: 0.55; border-radius: 1px; }
.dash-bar-col.today .dash-seg.zero { background: var(--ink-muted); opacity: 0.75; }
.dash-chart-axis {
  display: flex; justify-content: space-between; margin-top: 7px;
  font-size: 11px; color: var(--ink-soft); font-variant-numeric: tabular-nums;
}
.dash-note { margin: 12px 0 0; font-size: 11.5px; line-height: 1.5; color: var(--ink-soft); }

.dash-recent-head {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;
}
.dash-link-btn {
  padding: 2px 4px; font-size: 12px; color: var(--ink-muted); width: auto;
}
.dash-link-btn:hover { color: var(--ink); background: transparent; text-decoration: underline; text-underline-offset: 3px; }
.dash-recent-list {
  display: flex; flex-direction: column;
  border-top: 1px solid var(--border);
}
.dash-recent-row {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  width: 100%; padding: 12px 6px; border-radius: 0;
  border-bottom: 1px solid var(--border);
}
.dash-recent-row:hover { background: var(--bg-hover); }
.dash-recent-main { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.dash-recent-title { font-size: 13.5px; font-weight: 550; color: var(--ink); }
.dash-recent-preview { font-size: 12.5px; color: var(--ink-muted); }
.dash-recent-meta {
  display: flex; align-items: center; gap: 6px;
  font-size: 11.5px; color: var(--ink-soft); font-variant-numeric: tabular-nums;
}
.dash-sep { opacity: 0.6; }
.dash-recent-open { font-size: 12px; color: var(--ink-soft); white-space: nowrap; flex: none; }
.dash-recent-row:hover .dash-recent-open { color: var(--ink); }
.dash-empty {
  padding: 28px 16px; text-align: center;
  border-bottom: 1px solid var(--border);
  display: flex; flex-direction: column; align-items: center; gap: 10px;
}

/* Studio tab polish (shared across Drafts, Threads, Dashboard, Timer, Prefs, Backup, Shortcuts) */
.dlg-tabs { padding: 0 18px; gap: 4px; }
.dlg-tabs button {
  padding: 10px 12px; border-radius: 0;
  border-bottom: 1.5px solid transparent; margin-bottom: -1px;
}
.dlg-tabs button:hover { background: transparent; color: var(--ink); }
.dlg-tabs button[aria-selected="true"] {
  background: transparent; color: var(--ink);
  border-bottom-color: var(--ink); font-weight: 550;
}
@media (prefers-reduced-motion: reduce) {
  .dash-bar-col, .dash-recent-row, .progress-fill { transition: none !important; }
}

/* Settings grid */
.pref-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 640px) { .pref-grid { grid-template-columns: 1fr; } }
.pref-row { display: flex; flex-direction: column; gap: 6px; background: var(--bg); border: 1px solid var(--border); border-radius: 12px; padding: 12px; }
.pref-row label { font-size: 12.5px; font-weight: 550; color: var(--ink); }
.seg { display: flex; flex-wrap: wrap; gap: 4px; }
.seg button { padding: 5px 10px; border-radius: 8px; border: 1px solid var(--border); font-size: 12px; color: var(--ink-muted); }
.seg button[aria-pressed="true"] { background: var(--bg-active); border-color: var(--accent); color: var(--ink); }

.kbd { display: inline-flex; padding: 2px 6px; border-radius: 6px; border: 1px solid var(--border-strong); background: var(--bg); font: 500 11.5px ui-monospace, Menlo, monospace; color: var(--ink); }
.shortcut-list { display: flex; flex-direction: column; gap: 6px; }
.shortcut-row { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; background: var(--bg); border: 1px solid var(--border); border-radius: 10px; font-size: 13px; }

.progress-track { width: 100%; height: 6px; border-radius: 999px; background: var(--border); overflow: hidden; margin: 10px 0; }
.progress-fill { height: 100%; background: var(--accent); width: 0%; transition: width 160ms ease; }

.timer-face { font: 600 48px/1.1 ui-monospace, "SF Mono", Menlo, monospace; color: var(--ink); text-align: center; margin: 16px 0; letter-spacing: 0.04em; font-variant-numeric: tabular-nums; }

#notice {
  position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%);
  background: var(--bg-elev); color: var(--ink);
  border: 1px solid var(--border-strong);
  padding: 10px 18px; border-radius: 999px;
  box-shadow: var(--shadow); z-index: 2147483647;
  font-size: 13px;
}
</style>

<button class="floating-open" id="open" aria-label="Open sidebar">${icon("sidebar")}</button>
<div id="scrim" aria-hidden="true"></div>

<aside aria-label="Writing sidebar">
  <div id="resize" role="separator" aria-orientation="vertical" aria-label="Sidebar width" tabindex="0" aria-valuemin="220" aria-valuemax="480" title="Drag to resize · Double-click to reset"></div>
  <header>
    <button id="brand" popovertarget="options" aria-label="Writer menu">
      <svg class="brand-mark" aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M18.9 2H22L14.4 10.7L23.3 22H16.3L10.8 14.8L4.5 22H1.3L9.3 12.9L0.8 2H8L13 8.6Z M17.4 20H19.3L7 3.9H4.9Z"/></svg>
      <span>Writer</span>
      ${icon("down")}
    </button>
    <button type="button" class="switch" id="focus-toggle" role="switch" aria-checked="true" title="Toggle focus mode (Alt+Shift+F)" aria-label="Focus mode">
      <span class="dot"></span><span id="focus-toggle-label" class="sr-only">ON</span>
    </button>
    <button id="search" aria-label="Search library" aria-expanded="false" aria-controls="filter-bar">${icon("search")}</button>
    <button id="collapse" aria-label="Close sidebar">${icon("sidebar")}</button>
  </header>

  <div id="filter-bar" hidden>
    <div class="search-box">${icon("search")}<input id="search-input" type="search" placeholder="Search drafts, threads, posts…" aria-label="Search drafts, threads, and posts"></div>
    <div class="filter-pills" id="filter-pills" role="group" aria-label="Filter items">
      <button type="button" data-filter="all" aria-pressed="true">All</button>
      <button type="button" data-filter="drafts" aria-pressed="false">Drafts</button>
      <button type="button" data-filter="threadDrafts" aria-pressed="false">Threads</button>
      <button type="button" data-filter="published" aria-pressed="false">Published</button>
      <button type="button" data-filter="observed" aria-pressed="false">Observed</button>
      <button type="button" data-filter="archived" aria-pressed="false">Archived</button>
    </div>
  </div>

  <button class="primary-action" id="new">${icon("pen")} <span>New post</span></button>
  <a href="/home" id="write" hidden>${icon("pen")} <span>Back to writing</span></a>
  <a id="profile" hidden>${icon("profile")} <span>My profile</span></a>
  <button id="timer-chip" hidden>${icon("timer")} <span id="timer-chip-label">25:00</span></button>

  <section>
    <h3>
      <button aria-expanded="true" aria-controls="drafts-wrap">${icon("down")} Drafts</button>
      <span class="count" id="drafts-count">0</span>
    </h3>
    <div id="drafts-wrap"><div id="drafts"></div></div>

    <h3>
      <button aria-expanded="true" aria-controls="thread-drafts-wrap">${icon("down")} Thread drafts</button>
      <span class="count" id="thread-drafts-count">0</span>
    </h3>
    <div id="thread-drafts-wrap"><div id="thread-drafts"></div></div>

    <h3>
      <button aria-expanded="true" aria-controls="posts-wrap">${icon("down")} My posts</button>
      <span class="count" id="posts-count">0</span>
    </h3>
    <div id="posts-wrap">
      <div id="threads"></div>
      <button id="more" class="muted" hidden>Show more</button>
    </div>
  </section>

  <div class="sidebar-footer">
    <button id="footer-drafts" title="Open Draft Manager">${icon("list")} <span>Manager</span></button>
    <button id="footer-wallpapers" title="Change background wallpaper" aria-label="Change background wallpaper">${icon("picture")}</button>
    <button id="footer-prefs" title="Preferences">${icon("sliders")} <span>Prefs</span></button>
  </div>
  <a id="footer-star" class="sidebar-star" href="https://github.com/mugenkyou/x-writing-studio" target="_blank" rel="noopener noreferrer" aria-label="Star on GitHub">${icon("star")} <span>Star on GitHub</span></a>

  <div id="options" popover>
    <button id="open-drafts">${icon("list")} Draft manager</button>
    <button id="open-threads">${icon("thread")} Thread studio</button>
    <button id="open-dashboard">${icon("chart")} Writing dashboard</button>
    <button id="open-timer">${icon("timer")} Focus timer</button>
    <hr>
    <button id="wallpapers">${icon("picture")} Backgrounds</button>
    <button id="open-prefs">${icon("sliders")} Preferences</button>
    <button id="open-backup">${icon("download")} Backup &amp; export</button>
    <button id="open-shortcuts">${icon("keyboard")} Shortcuts</button>
    <hr>
    <button id="import">${icon("archive")} Import X archive</button>
    <a href="/compose/post/unsent/drafts">${icon("save")} X native drafts</a>
    <hr>
    <button id="menu-focus-off" class="danger">${icon("power")} Turn focus mode off</button>
  </div>
  <input id="files" type="file" accept=".js,.json" multiple hidden>
  <input id="backup-file" type="file" accept=".json" hidden>
</aside>

<dialog id="gallery" aria-label="Backgrounds">
  <div class="dlg-head">
    <h2>Backgrounds</h2>
    <button id="dismiss" aria-label="Close backgrounds">${icon("close")}</button>
  </div>
  <div id="choices"></div>
</dialog>

<dialog id="studio-dialog" aria-label="Writer Studio">
  <div class="dlg-head">
    <h2 id="studio-title">Writer Studio</h2>
    <button id="studio-close" aria-label="Close studio">${icon("close")}</button>
  </div>
  <div class="dlg-tabs" role="tablist" aria-label="Studio sections">
    <button role="tab" data-tab="drafts" aria-selected="false">Drafts</button>
    <button role="tab" data-tab="threads" aria-selected="false">Threads</button>
    <button role="tab" data-tab="dashboard" aria-selected="false">Dashboard</button>
    <button role="tab" data-tab="timer" aria-selected="false">Focus timer</button>
    <button role="tab" data-tab="prefs" aria-selected="false">Preferences</button>
    <button role="tab" data-tab="backup" aria-selected="false">Backup</button>
    <button role="tab" data-tab="shortcuts" aria-selected="false">Shortcuts</button>
  </div>
  <div class="dlg-body" id="studio-body"></div>
</dialog>

<dialog id="archive-dialog" aria-label="Import X Archive">
  <div class="dlg-head">
    <h2>Import X archive</h2>
    <button id="archive-close" aria-label="Close archive importer">${icon("close")}</button>
  </div>
  <div class="dlg-body" id="archive-body"></div>
</dialog>

<div id="notice" role="status" aria-live="polite" hidden></div>
`;

const searchInput = get("#search-input");

get("#options").addEventListener("click", () => {
  try {
    get("#options").hidePopover();
  } catch {}
});

for (const button of panel.querySelectorAll("h3 button")) {
  const list = get("#" + button.getAttribute("aria-controls"));
  button.addEventListener("click", () => {
    list.hidden = !list.hidden;
    button.setAttribute("aria-expanded", String(!list.hidden));
  });
}

function toggleSearch() {
  const bar = get("#filter-bar");
  bar.hidden = !bar.hidden;
  get("#search").setAttribute("aria-expanded", String(!bar.hidden));
  if (bar.hidden) {
    searchInput.value = "";
    libraryFilter = "all";
    for (const pill of get("#filter-pills").children) {
      pill.setAttribute("aria-pressed", String(pill.dataset.filter === "all"));
    }
    visibleThreads = 50;
    scheduleLibrary();
    get("#search").focus();
  } else {
    for (const button of panel.querySelectorAll(
      'h3 button[aria-expanded="false"]',
    )) {
      button.click();
    }
    searchInput.focus();
  }
}

get("#search").addEventListener("click", toggleSearch);
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    toggleSearch();
  }
});
searchInput.addEventListener("input", () => {
  visibleThreads = 50;
  scheduleLibrary();
});

for (const pill of get("#filter-pills").children) {
  pill.addEventListener("click", () => {
    libraryFilter = pill.dataset.filter;
    for (const btn of get("#filter-pills").children) {
      btn.setAttribute("aria-pressed", String(btn === pill));
    }
    visibleThreads = 50;
    scheduleLibrary();
  });
}

function layout() {
  get("aside").inert = !expanded;
  get("#open").inert = expanded;
  const scrim = get("#scrim");
  if (scrim) {
    scrim.classList.toggle(
      "show",
      Boolean(expanded && !wide.matches && host.isConnected),
    );
  }
  document.documentElement.classList.toggle(
    "wo-expanded",
    focusEnabled && expanded && host.isConnected,
  );
}

get("#scrim")?.addEventListener("click", () => {
  expanded = false;
  layout();
});

get("#collapse").addEventListener("click", () => {
  expanded = false;
  layout();
});
get("#open").addEventListener("click", () => {
  expanded = true;
  layout();
});
wide.onchange = () => {
  expanded = wide.matches;
  layout();
};

function setFocusSwitchUI(enabled) {
  const sw = get("#focus-toggle");
  sw.setAttribute("aria-checked", String(Boolean(enabled)));
  get("#focus-toggle-label").textContent = enabled ? "ON" : "OFF";
}

async function requestToggleFocus(next) {
  const target = typeof next === "boolean" ? next : !focusEnabled;
  // Apply immediately for responsive UI; persist as single source of truth.
  if (typeof setFocusMode === "function") setFocusMode(target);
  try {
    await chrome.runtime.sendMessage({ action: "setFocus", enabled: target });
  } catch {
    await store.set({ focusEnabled: target }).catch(() => {});
  }
}

get("#focus-toggle").addEventListener("click", () =>
  requestToggleFocus(!focusEnabled),
);
get("#menu-focus-off").addEventListener("click", () =>
  requestToggleFocus(false),
);

// Sidebar resize
const grip = get("#resize");
function resize(value) {
  const w = Math.max(220, Math.min(480, Math.round(Number(value) || 270)));
  preferences.sidebarWidth = w;
  document.documentElement.style.setProperty("--wo-width", w + "px");
  grip.setAttribute("aria-valuenow", String(w));
}

grip.onpointerdown = (event) => {
  if (event.button !== 0) return;
  grip.setPointerCapture(event.pointerId);
  document.documentElement.classList.add("wo-resizing");
};
let pendingWidth;
let resizeFrame;
function commitWidth() {
  resizeFrame = null;
  resize(pendingWidth);
}
grip.onpointermove = (event) => {
  if (!grip.hasPointerCapture(event.pointerId)) return;
  pendingWidth = event.clientX;
  if (!resizeFrame) resizeFrame = requestAnimationFrame(commitWidth);
};
grip.onlostpointercapture = () => {
  if (resizeFrame) {
    cancelAnimationFrame(resizeFrame);
    commitWidth();
  }
  document.documentElement.classList.remove("wo-resizing");
  savePreferences({ sidebarWidth: preferences.sidebarWidth });
};
grip.ondblclick = () => {
  resize(270);
  savePreferences({ sidebarWidth: 270 });
};
grip.onkeydown = (event) => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const next =
    preferences.sidebarWidth + (event.key === "ArrowLeft" ? -10 : 10);
  resize(next);
  savePreferences({ sidebarWidth: preferences.sidebarWidth });
};

// Backgrounds & preferences
function imageFor(name) {
  const file = WO.SCENE_FILES?.[name];
  if (!file) return "none";
  return `url("${chrome.runtime.getURL(file)}")`;
}

function applyPreferences(next) {
  preferences = WO.normalizePreferences(next);
  const docEl = document.documentElement;
  const effectiveTheme =
    preferences.wallpaper === "paper" ? "light" : preferences.theme;
  host.setAttribute("data-theme", effectiveTheme);
  docEl.classList.toggle("wo-theme-light", effectiveTheme === "light");
  docEl.classList.toggle("wo-paper", preferences.wallpaper === "paper");
  docEl.classList.toggle("wo-font-serif", preferences.fontFamily === "serif");
  docEl.classList.toggle("wo-font-mono", preferences.fontFamily === "mono");
  docEl.classList.toggle(
    "wo-width-narrow",
    preferences.editorWidth === "narrow",
  );
  docEl.classList.toggle(
    "wo-width-comfortable",
    preferences.editorWidth === "comfortable",
  );
  docEl.classList.toggle("wo-width-wide", preferences.editorWidth === "wide");
  docEl.classList.toggle(
    "wo-spacing-compact",
    preferences.spacing === "compact",
  );
  docEl.style.setProperty("--wo-font-size", preferences.fontSize + "px");
  docEl.style.setProperty("--wo-width", preferences.sidebarWidth + "px");
  grip.setAttribute("aria-valuenow", String(preferences.sidebarWidth));
  const img = imageFor(preferences.wallpaper);
  docEl.style.setProperty("--wo-wallpaper", img);
  sceneMain?.style.setProperty("--write-only-scene", img);
  for (const tile of get("#choices").children) {
    tile.setAttribute(
      "aria-pressed",
      String(tile.value === preferences.wallpaper),
    );
  }
  if (typeof updateComposerMetrics === "function") updateComposerMetrics();
  if (typeof schedulePortfolioRender === "function") schedulePortfolioRender();
}

async function savePreferences(patch) {
  const next = WO.normalizePreferences({ ...preferences, ...patch });
  applyPreferences(next);
  try {
    await store.set({
      preferences: next,
      // Keep legacy keys in sync for backward compatibility.
      wallpaper: next.wallpaper,
      sidebarWidth: next.sidebarWidth,
    });
  } catch {
    notice("Couldn’t save preferences.");
  }
}

function openWallpaperGallery() {
  const grid = get("#choices");
  if (!grid.childElementCount) {
    for (const [name, title] of Object.entries(WO.SCENES)) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.value = name;
      const preview = document.createElement("span");
      preview.className = "preview";
      if (name === "paper") {
        preview.style.backgroundColor = "#f7f4ee";
      } else if (name === "plain") {
        preview.style.backgroundColor = "#000000";
      } else {
        preview.style.backgroundImage = imageFor(name);
      }
      const label = document.createElement("span");
      label.textContent = title;
      tile.append(preview, label);
      tile.addEventListener("click", () => {
        const themePatch =
          name === "paper"
            ? { wallpaper: name, theme: "light" }
            : { wallpaper: name };
        savePreferences(themePatch);
        get("#gallery").close();
        if (!wide.matches) {
          expanded = false;
          layout();
        }
      });
      grid.append(tile);
    }
  }
  applyPreferences(preferences);
  get("#gallery").showModal();
}

get("#wallpapers").addEventListener("click", openWallpaperGallery);
get("#footer-wallpapers").addEventListener("click", openWallpaperGallery);
get("#dismiss").addEventListener("click", () => get("#gallery").close());

// Load persisted preferences with legacy migration.
store
  .get(["preferences", "wallpaper", "sidebarWidth"])
  .then((data) => {
    const migrated = WO.normalizePreferences(data.preferences, {
      wallpaper: data.wallpaper,
      sidebarWidth: data.sidebarWidth,
    });
    applyPreferences(migrated);
  })
  .catch(() => {});

function showPanel(main) {
  sceneMain = main || null;
  if (main && focusEnabled) {
    if (!document.body) return;
    if (!host.isConnected) document.body.append(host);
    const writing = !document.documentElement.classList.contains("wo-native");
    host.toggleAttribute("data-reading", !writing);
    get("#write").hidden = writing;
    get("#new").hidden = !writing;
    setFocusSwitchUI(focusEnabled);
    get("#profile").toggleAttribute(
      "aria-current",
      Boolean(account && WO.normalizePath(location.pathname) === "/" + account),
    );
    if (libraryChanged) renderLibrary();
    for (const link of panel.querySelectorAll("#threads a")) {
      if (
        WO.normalizePath(link.pathname) === WO.normalizePath(location.pathname)
      ) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }
    applyPreferences(preferences);
  } else {
    editing = null;
    if (get("#gallery")?.open) get("#gallery").close();
    if (get("#studio-dialog")?.open) get("#studio-dialog").close();
    if (get("#archive-dialog")?.open) get("#archive-dialog").close();
    host.remove();
  }
  layout();
}

let noticeTimer;
function notice(message) {
  const box = get("#notice");
  box.textContent = message;
  box.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    box.hidden = true;
  }, 3500);
}

function downloadFile(
  filename,
  content,
  mimeType = "text/plain;charset=utf-8",
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function scheduleLibrary() {
  if (libraryFrame || !host.isConnected) return;
  libraryFrame = requestAnimationFrame(renderLibrary);
}
get("#more").addEventListener("click", () => {
  visibleThreads += 50;
  renderLibrary();
});

function renderLibrary() {
  libraryFrame = null;
  if (libraryChanged) {
    sortedRows = Object.values(items)
      .filter(
        (row) =>
          row &&
          (row.type === "drafts" ||
            row.type === "threadDrafts" ||
            row.original),
      )
      .sort(
        (a, b) => (b.updatedAt || b.date || 0) - (a.updatedAt || a.date || 0),
      );
    libraryChanged = false;
  }
  const query = searchInput.value.trim().toLowerCase();

  // Drafts
  const draftList = get("#drafts");
  draftList.replaceChildren();
  const drafts = sortedRows.filter((row) => {
    if (row.type !== "drafts") return false;
    if (libraryFilter !== "all" && libraryFilter !== "drafts") return false;
    if (!query) return true;
    return (
      (row.title || "").toLowerCase().includes(query) ||
      (row.text || "").toLowerCase().includes(query)
    );
  });
  get("#drafts-count").textContent = String(drafts.length);
  if (!drafts.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = query
      ? "No matching drafts."
      : "No drafts yet. Start writing and save locally.";
    draftList.append(empty);
  } else {
    for (const row of drafts) {
      const link = document.createElement("button");
      link.type = "button";
      link.addEventListener("click", () => openDraft(row));
      link.innerHTML = icon("pen") + '<span class="ellipsis"></span>';
      link.lastChild.textContent = row.title || WO.deriveTitle(row.text);
      link.title = (row.text || "").slice(0, 220);
      draftList.append(draftRow(row, link));
    }
  }

  // Thread drafts
  const tdList = get("#thread-drafts");
  tdList.replaceChildren();
  const threadDrafts = sortedRows.filter((row) => {
    if (row.type !== "threadDrafts") return false;
    if (libraryFilter !== "all" && libraryFilter !== "threadDrafts")
      return false;
    if (!query) return true;
    const hay = [row.title || "", ...(row.posts || []).map((p) => p.text || "")]
      .join("\n")
      .toLowerCase();
    return hay.includes(query);
  });
  get("#thread-drafts-count").textContent = String(threadDrafts.length);
  if (!threadDrafts.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = query
      ? "No matching thread drafts."
      : "No thread drafts yet.";
    tdList.append(empty);
  } else {
    for (const row of threadDrafts) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.addEventListener("click", () => openStudio("threads", row.id));
      btn.innerHTML = icon("thread") + '<span class="ellipsis"></span>';
      btn.lastChild.textContent =
        row.title || WO.deriveTitle(row.posts?.[0]?.text, "Untitled thread");
      btn.title = `${row.posts?.length || 1} posts`;
      tdList.append(btn);
    }
  }

  // My posts (strictly verified published / archived / profile-verified posts only, newest first)
  const postList = get("#threads");
  postList.replaceChildren();
  const posts = sortedRows
    .filter((row) => {
      if (!WO.isVerifiedMyPost(row, account)) return false;
      const src = WO.postSource(row);
      if (libraryFilter === "drafts" || libraryFilter === "threadDrafts")
        return false;
      if (
        ["published", "observed", "archived"].includes(libraryFilter) &&
        src !== libraryFilter
      )
        return false;
      if (!query) return true;
      return (row.text || "").toLowerCase().includes(query);
    })
    .sort(WO.comparePostsNewestFirst);
  get("#posts-count").textContent = String(posts.length);
  get("#more").hidden = posts.length <= visibleThreads;
  const slice = posts.slice(0, visibleThreads);
  if (!slice.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = query
      ? "No matching posts."
      : "Open your profile or import an archive to see posts here.";
    postList.append(empty);
  } else {
    for (const row of slice) {
      const a = document.createElement("a");
      a.className = "post-link";
      a.href = "/" + account + "/status/" + row.id;
      a.dataset.post = row.id;
      if (
        WO.normalizePath(location.pathname) === WO.normalizePath(a.pathname)
      ) {
        a.setAttribute("aria-current", "page");
      }
      const span = document.createElement("span");
      span.className = "ellipsis";
      span.textContent = row.text || "Media post";
      const src = WO.postSource(row);
      const dot = document.createElement("span");
      dot.className = "src-dot";
      dot.dataset.src = src;
      dot.title =
        src.charAt(0).toUpperCase() +
        src.slice(1) +
        (row.date ? " · " + WO.formatShortDate(row.date) : "");
      a.title = row.text || "Read post and replies";
      a.append(span, dot);
      postList.append(a);
    }
  }
}

function keyFor(row) {
  return account + ":" + row.type + ":" + row.id;
}

function normalizeStoredItem(key, value) {
  if (!value || typeof value !== "object") return null;
  if (value.type === "drafts") return WO.normalizeDraft(value);
  if (value.type === "threadDrafts") return WO.normalizeThread(value);
  if (value.type === "threads") {
    return {
      ...value,
      source: WO.postSource(value),
    };
  }
  return value;
}

async function loadAccountData(name) {
  const prefix = name + ":";
  let data = {};
  // Use Chrome 130+ getKeys() when available to avoid loading other accounts' huge archives.
  if (typeof store.getKeys === "function") {
    try {
      const allKeys = await store.getKeys();
      const accountKeys = allKeys.filter((k) => k.startsWith(prefix));
      if (accountKeys.length) data = await store.get(accountKeys);
    } catch {
      data = await store.get(null);
    }
  } else {
    data = await store.get(null);
  }
  if (name !== account) return;
  const next = {};
  for (const [key, value] of Object.entries(data)) {
    if (!key.startsWith(prefix)) continue;
    const normalized = normalizeStoredItem(key, value);
    if (normalized) next[key] = normalized;
  }
  items = next;
  libraryChanged = true;
  loaded = true;
  attachDraftButton(document.querySelector('[data-write-only="form"]'));
  renderLibrary();
  if (
    typeof profileColumn !== "undefined" &&
    profileColumn &&
    WO.classifyRoute(location.pathname, name).profilePosts
  ) {
    collectThreads(profileColumn.querySelectorAll("article"));
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.focusEnabled && typeof setFocusMode === "function") {
    const val =
      typeof changes.focusEnabled.newValue === "boolean"
        ? changes.focusEnabled.newValue
        : true;
    setFocusMode(val);
  }
  if (changes.preferences || changes.wallpaper || changes.sidebarWidth) {
    const nextRaw = changes.preferences?.newValue || preferences;
    const legacy = {
      wallpaper: changes.wallpaper?.newValue,
      sidebarWidth: changes.sidebarWidth?.newValue,
    };
    applyPreferences(WO.normalizePreferences(nextRaw, legacy));
  }
  if (!account) return;
  const prefix = account + ":";
  let touched = false;
  for (const [key, change] of Object.entries(changes)) {
    if (!key.startsWith(prefix)) continue;
    touched = true;
    if (change.newValue) {
      const normalized = normalizeStoredItem(key, change.newValue);
      if (normalized) items[key] = normalized;
    } else {
      delete items[key];
    }
  }
  if (touched) {
    libraryChanged = true;
    scheduleLibrary();
    if (typeof refreshStudioIfOpen === "function") refreshStudioIfOpen();
  }
});

function syncAccount(profile, accountControl) {
  let handle = profile?.pathname?.split("/")[1];
  if (
    handle &&
    [
      "home",
      "explore",
      "notifications",
      "messages",
      "bookmarks",
      "lists",
      "settings",
      "compose",
      "search",
      "i",
    ].includes(handle.toLowerCase())
  ) {
    handle = "";
  }
  if (!handle && accountControl?.textContent) {
    const match = accountControl.textContent.match(/@([a-zA-Z0-9_]{1,15})\b/);
    handle = match?.[1];
  }
  const name = (handle || "").toLowerCase();
  if (account === name) return;
  if (typeof stopPublishWatch === "function") stopPublishWatch();
  account = name;
  visibleThreads = 50;
  libraryChanged = true;
  loaded = false;
  items = {};
  editing = null;
  searchInput.value = "";
  renderLibrary();
  get("#profile").hidden = !name;
  if (name) get("#profile").href = "/" + name;
  if (!name) return;
  loadAccountData(name).catch(() => {
    notice("Couldn’t load local drafts for @" + name);
  });
}

// Collect strictly from the signed-in user's own Posts tab — never Home,
// other people's profiles, Replies, Reposts, or embedded quoted posts.
function collectThreads(posts) {
  if (!loaded || !account) return;
  if (!WO.classifyRoute(location.pathname, account).profilePosts) return;
  const additions = {};
  for (const post of posts) {
    if (!post.isConnected) continue;
    if (post.closest?.('[data-wo-rec], [data-testid="placementTracking"], div[role="link"]')) {
      continue;
    }
    const entry = readArticle(post);
    if (!entry) continue;
    const original =
      entry.author === account && !entry.isReply && !entry.isRepost;
    post.toggleAttribute("data-wo-excluded", !original);
    const cell = post.closest?.('[data-testid="cellInnerDiv"]');
    if (cell) {
      const hasVisibleArticle = Array.from(
        cell.querySelectorAll("article"),
      ).some((a) => !a.hasAttribute("data-wo-excluded"));
      cell.toggleAttribute("data-wo-excluded-cell", !hasVisibleArticle);
    }
    if (!original) continue;
    const key = account + ":threads:" + entry.id;
    const old = items[key];
    // Never downgrade a confirmed published or archive entry to observed.
    if (old?.published || old?.archive) continue;
    const row = {
      type: "threads",
      original: true,
      verified: true,
      source: "observed",
      author: account,
      id: entry.id,
      text: entry.text,
      date: entry.hasDate ? entry.date : old?.date || 0,
    };
    if (!old?.original || !old.verified || old.author !== account || old.text !== row.text) {
      additions[key] = row;
    }
  }
  if (!Object.keys(additions).length) return;
  store.set(additions).catch(() => {});
}

// Keep key events inside the sidebar/dialogs from triggering X shortcuts.
panel.addEventListener("keydown", (event) => {
  event.stopPropagation();
  if (event.key === "Escape") {
    if (get("#gallery").open) get("#gallery").close();
    else if (get("#studio-dialog").open) get("#studio-dialog").close();
    else if (get("#archive-dialog").open) get("#archive-dialog").close();
  }
});

function findEditor(scope = document) {
  const form =
    scope === document
      ? document.querySelector('[data-write-only="form"]')
      : scope;
  if (!form) return null;
  return (
    form.querySelector('[data-testid="tweetTextarea_0"]') ||
    form.querySelector('[role="textbox"][contenteditable="true"]') ||
    form.querySelector(
      'textarea[aria-label*="What" i], textarea[placeholder*="What" i], textarea',
    )
  );
}

function findPostButton(scope) {
  if (!scope) return null;
  const direct = scope.querySelector(
    '[data-testid="tweetButtonInline"], [data-testid="tweetButton"]',
  );
  if (direct) return direct;
  const submit = scope.querySelector('button[type="submit"]');
  if (submit) return submit;
  const buttons = scope.querySelectorAll('button, [role="button"]');
  for (const btn of buttons) {
    if (btn.id === "wo-save" || btn.classList?.contains("wo-mini-btn"))
      continue;
    const label = (btn.textContent || "").trim();
    if (/^(post|tweet|reply)$/i.test(label)) return btn;
  }
  return null;
}

function editor() {
  return findEditor(document);
}

function readEditorText(target) {
  if (!target) return "";
  if (target.tagName === "TEXTAREA" || target.tagName === "INPUT") {
    return target.value || "";
  }
  return target.innerText || "";
}

function writeEditorText(target, text) {
  if (!target) return false;
  if (target.tagName === "TEXTAREA") {
    const proto =
      typeof HTMLTextAreaElement !== "undefined"
        ? HTMLTextAreaElement.prototype
        : null;
    const setter = proto
      ? Object.getOwnPropertyDescriptor(proto, "value")?.set
      : null;
    if (setter) setter.call(target, text);
    else target.value = text;
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  return false;
}

// Prefer X's own router links; save non-empty composer text before leaving Home.
get("aside").addEventListener("click", async (event) => {
  const link = event.target.closest("a");
  if (
    !link ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    link.target === "_blank" ||
    link.origin !== location.origin
  )
    return;
  event.preventDefault();
  const path = link.pathname;
  if (!wide.matches) {
    expanded = false;
    layout();
  }
  if (WO.normalizePath(path) === WO.normalizePath(location.pathname))
    return window.scrollTo(0, 0);

  const text = readEditorText(editor());
  if (text?.trim() && account) {
    const norm = WO.normalizeTextForCompare(text);
    const exists = Object.values(items).some(
      (row) =>
        row.type === "drafts" && WO.normalizeTextForCompare(row.text) === norm,
    );
    if (!exists) {
      const existing = editing ? items[account + ":drafts:" + editing] : null;
      const draft = WO.createDraftRecord(text, {
        id: editing || undefined,
        createdAt: existing?.createdAt,
        title: existing?.title,
      });
      try {
        await store.set({ [keyFor(draft)]: draft });
      } catch {
        return notice("Couldn’t save this text. Copy it before leaving.");
      }
    }
  }
  const nativeLink = document.querySelector(
    `a[href="${CSS.escape(path)}" i]:not([target="_blank"])`,
  );
  if (nativeLink) nativeLink.click();
  else location.assign(path);
});
