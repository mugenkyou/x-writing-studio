// Personal writing portfolio view for "My profile".
// Reads real data from the mounted X profile DOM and forwards native actions
// (Edit profile, Reply, Repost, Like, Bookmark, tab navigation, post links)
// directly to X's real elements. Zero fake data, zero backend, zero API calls.
const portfolioHost = document.createElement("div");
portfolioHost.id = "wo-profile-host";
const portfolioRoot = portfolioHost.attachShadow({ mode: "closed" });

let portfolioColumn = null;
let portfolioObserver = null;
let portfolioFrame = null;
let portfolioBypassedPath = "";
let portfolioActive = false;
let portfolioSyncTimer = null;

portfolioRoot.innerHTML = `
<style>
:host {
  all: initial;
  position: fixed;
  inset: 0 0 0 var(--wo-rail, 0px);
  z-index: 3;
  overflow-y: auto;
  overflow-x: hidden;
  background: #000000;
  color: #ffffff;
  font: 15px/1.55 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  transition: left 220ms cubic-bezier(.2, .8, .2, 1);
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
}
:host([data-theme="light"]) {
  background: #f7f4ee;
  color: #181614;
  scrollbar-color: rgba(24, 22, 20, 0.2) transparent;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; background: transparent; border: 0; cursor: pointer; }
button:focus-visible, a:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }
:host([data-theme="light"]) button:focus-visible,
:host([data-theme="light"]) a:focus-visible { outline-color: #181614; }

.wrap {
  width: 100%;
  max-width: 820px;
  margin-inline: auto;
  padding: 24px 28px 80px;
}

/* Top utility bar */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}
.topbar-left, .topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: #d4d4d4;
  font-size: 12.5px;
  font-weight: 500;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}
.pill-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.34);
  color: #ffffff;
}
.pill-btn.primary {
  background: #ffffff;
  color: #000000;
  border-color: #ffffff;
  font-weight: 600;
}
.pill-btn.primary:hover { opacity: 0.9; }
:host([data-theme="light"]) .pill-btn {
  border-color: rgba(24, 22, 20, 0.16);
  color: #554e45;
}
:host([data-theme="light"]) .pill-btn:hover {
  background: rgba(24, 22, 20, 0.06);
  color: #181614;
}
:host([data-theme="light"]) .pill-btn.primary {
  background: #181614;
  color: #f7f4ee;
  border-color: #181614;
}

/* Compact tasteful cover banner */
.hero {
  position: relative;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  padding-bottom: 20px;
}
:host([data-theme="light"]) .hero {
  border-color: rgba(24, 22, 20, 0.12);
}
.banner {
  width: 100%;
  height: 152px;
  border-radius: 14px;
  overflow: hidden;
  background: #0d0d0d;
  border: 1px solid rgba(255, 255, 255, 0.08);
}
:host([data-theme="light"]) .banner {
  background: #ebe6dc;
  border-color: rgba(24, 22, 20, 0.08);
}
.banner img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.identity-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-top: -36px;
  padding-inline: 12px;
}
.identity-row.no-banner {
  margin-top: 0;
  padding-inline: 0;
  align-items: center;
}
.avatar {
  width: 78px;
  height: 78px;
  border-radius: 999px;
  overflow: hidden;
  border: 3px solid #000000;
  background: #141414;
  flex: none;
  display: grid;
  place-items: center;
  color: #a3a3a3;
  font-weight: 600;
  font-size: 26px;
}
:host([data-theme="light"]) .avatar {
  border-color: #f7f4ee;
  background: #e5dfd3;
  color: #554e45;
}
.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.profile-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 4px;
}
.identity-text {
  margin-top: 12px;
  padding-inline: 12px;
}
.identity-text.no-banner { padding-inline: 0; }
.display-name {
  margin: 0;
  font: 650 clamp(22px, 2.8vw, 28px)/1.2 system-ui, -apple-system, sans-serif;
  letter-spacing: -0.025em;
}
.handle {
  margin: 3px 0 0;
  font-size: 14px;
  color: #8f8f8f;
}
:host([data-theme="light"]) .handle { color: #6e665c; }
.bio {
  margin: 12px 0 0;
  max-width: 62ch;
  font-size: 15px;
  line-height: 1.55;
  color: #e5e5e5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
:host([data-theme="light"]) .bio { color: #2b2622; }
.meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 16px;
  margin-top: 12px;
  font-size: 13px;
  color: #9e9e9e;
}
:host([data-theme="light"]) .meta-row { color: #665e54; }
.meta-row a {
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: rgba(255, 255, 255, 0.28);
}
.meta-row a:hover { color: #ffffff; }
:host([data-theme="light"]) .meta-row a:hover { color: #181614; }
.stats-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px;
  margin-top: 14px;
  font-size: 13.5px;
  color: #9e9e9e;
}
.stats-row strong {
  color: #ffffff;
  font-weight: 600;
  margin-right: 4px;
  font-variant-numeric: tabular-nums;
}
:host([data-theme="light"]) .stats-row strong { color: #181614; }

/* Navigation tabs */
.tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  overflow-x: auto;
  scrollbar-width: none;
}
:host([data-theme="light"]) .tabs { border-color: rgba(24, 22, 20, 0.12); }
.tabs a,
.tabs button {
  padding: 10px 14px;
  font-size: 13.5px;
  font-weight: 500;
  color: #8f8f8f;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
  transition: color 140ms ease, border-color 140ms ease;
}
.tabs a:hover,
.tabs button:hover { color: #ffffff; }
.tabs a[aria-current="page"],
.tabs button[aria-current="page"] {
  color: #ffffff;
  border-bottom-color: #ffffff;
  font-weight: 600;
}
:host([data-theme="light"]) .tabs a:hover,
:host([data-theme="light"]) .tabs button:hover { color: #181614; }
:host([data-theme="light"]) .tabs a[aria-current="page"],
:host([data-theme="light"]) .tabs button[aria-current="page"] {
  color: #181614;
  border-bottom-color: #181614;
}

/* Clean chronological writing feed */
.feed {
  display: flex;
  flex-direction: column;
}
.post {
  padding: 22px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
:host([data-theme="light"]) .post { border-color: rgba(24, 22, 20, 0.1); }
.post-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}
.post-avatar {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  overflow: hidden;
  background: #141414;
  flex: none;
}
.post-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.post-byline {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  font-size: 13.5px;
}
.post-byline strong { font-weight: 600; color: #ffffff; }
:host([data-theme="light"]) .post-byline strong { color: #181614; }
.post-byline span, .post-byline a { color: #8c8c8c; font-size: 13px; }
.post-byline a:hover { text-decoration: underline; color: #d4d4d4; }
.pinned-tag {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #a3a3a3;
  margin-bottom: 6px;
}
.post-text {
  margin: 0;
  max-width: 68ch;
  font-size: 16.5px;
  line-height: 1.62;
  color: #f5f5f5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
:host([data-theme="light"]) .post-text { color: #1f1b18; }
.post-media {
  display: grid;
  gap: 8px;
  margin-top: 12px;
  max-width: 620px;
}
.post-media.cols-2 { grid-template-columns: 1fr 1fr; }
.post-media img {
  width: 100%;
  max-height: 420px;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: block;
}
.post-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  margin-top: 12px;
}
.act {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 8px;
  margin-left: -8px;
  border-radius: 8px;
  font-size: 12.5px;
  color: #8c8c8c;
  font-variant-numeric: tabular-nums;
  transition: background-color 140ms ease, color 140ms ease;
}
.act:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}
.act.active { color: #ffffff; font-weight: 600; }
:host([data-theme="light"]) .act:hover {
  background: rgba(24, 22, 20, 0.06);
  color: #181614;
}
.act svg { width: 15px; height: 15px; stroke: currentColor; stroke-width: 1.7; fill: none; stroke-linecap: round; stroke-linejoin: round; }

.empty-state {
  padding: 48px 16px;
  text-align: center;
  color: #8f8f8f;
  font-size: 14.5px;
}
.empty-state p { margin: 0 0 14px; }
.load-more-row {
  display: flex;
  justify-content: center;
  padding-top: 24px;
}

@media (max-width: 1059px) {
  :host { inset: 0; }
  .wrap { padding: 62px 16px 72px; }
  .banner { height: 124px; }
  .avatar { width: 64px; height: 64px; }
  .identity-row { margin-top: -30px; padding-inline: 6px; }
  .identity-text { padding-inline: 6px; }
  .post-text { font-size: 15.5px; }
}
@media (max-width: 520px) {
  .post-media.cols-2 { grid-template-columns: 1fr; }
  .topbar { flex-wrap: wrap; }
}
@media (prefers-reduced-motion: reduce) {
  :host { transition: none; }
}
</style>
<div class="wrap" id="pf-wrap"></div>
`;

const pfSvg = {
  reply: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  repost: '<svg viewBox="0 0 24 24"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
  like: '<svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l7.78-7.78a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  open: '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M8 7h9v9"/></svg>'
};

function safeImageUrl(raw) {
  if (typeof raw !== "string") return "";
  try {
    const u = new URL(raw, location.origin);
    if (u.protocol !== "https:") return "";
    if (/(?:^|\.)twimg\.com$/i.test(u.hostname)) return u.href;
    return "";
  } catch {
    return "";
  }
}

function safeExternalUrl(raw) {
  if (typeof raw !== "string") return "";
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    return u.href;
  } catch {
    return "";
  }
}

function safeRelativePath(raw) {
  if (typeof raw !== "string") return "";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "";
  return raw;
}

function pfEl(tag, opts = {}, children = []) {
  const node = document.createElement(tag);
  if (opts.class) node.className = opts.class;
  if (opts.text !== undefined) node.textContent = String(opts.text);
  if (opts.href) node.setAttribute("href", opts.href);
  if (opts.src) node.setAttribute("src", opts.src);
  if (opts.alt !== undefined) node.setAttribute("alt", opts.alt);
  if (opts.target) node.setAttribute("target", opts.target);
  if (opts.rel) node.setAttribute("rel", opts.rel);
  if (opts.type) node.setAttribute("type", opts.type);
  if (opts.ariaCurrent) node.setAttribute("aria-current", opts.ariaCurrent);
  if (opts.ariaLabel) node.setAttribute("aria-label", opts.ariaLabel);
  if (opts.onClick) node.addEventListener("click", opts.onClick);
  for (const child of children) {
    if (child) node.append(child);
  }
  return node;
}

// ---------- DEFENSIVE PROFILE METADATA EXTRACTOR ----------
function extractProfileMeta(column, handle) {
  const meta = {
    handle: handle || account || "",
    name: "",
    bio: "",
    location: "",
    website: "",
    websiteLabel: "",
    following: "",
    followers: "",
    bannerUrl: "",
    avatarUrl: "",
    editBtn: null,
    followBtn: null
  };
  if (!column) return meta;

  // Banner image (classic + new Tailwind X)
  const bannerImg =
    column.querySelector('a[href$="/header_photo"] img') ||
    column.querySelector('img[src*="profile_banners"]');
  if (bannerImg) meta.bannerUrl = safeImageUrl(bannerImg.currentSrc || bannerImg.src);

  // Avatar image (classic + new Tailwind X)
  const avatarImg =
    column.querySelector('a[href$="/photo"] img') ||
    column.querySelector(`[data-testid^="UserAvatar-Container-"] img`) ||
    column.querySelector('img[src*="profile_images"]');
  if (avatarImg && !avatarImg.closest?.("article")) {
    meta.avatarUrl = safeImageUrl(avatarImg.currentSrc || avatarImg.src);
  }

  // Name & handle
  const userNameBlock = column.querySelector('[data-testid="UserName"]');
  if (userNameBlock) {
    const spans = Array.from(userNameBlock.querySelectorAll("span"))
      .map(s => (s.textContent || "").trim())
      .filter(Boolean);
    const nameCandidate = spans.find(t => !t.startsWith("@"));
    if (nameCandidate) meta.name = nameCandidate;
    const handleCandidate = spans.find(t => t.startsWith("@"));
    if (handleCandidate) meta.handle = handleCandidate.replace(/^@/, "");
  } else {
    // Fallback for new Tailwind X (first h1/h2 outside article)
    for (const h of column.querySelectorAll("h1, h2")) {
      if (h.closest("article, [data-wo-rec]")) continue;
      const t = (h.textContent || "").trim();
      if (t && !/^(home|posts|who to follow|you might like)$/i.test(t) && t.length <= 60) {
        meta.name = t;
        break;
      }
    }
  }

  // Bio
  const bioEl = column.querySelector('[data-testid="UserDescription"]');
  if (bioEl) meta.bio = (bioEl.innerText || bioEl.textContent || "").trim();

  // Location & Website
  const locEl = column.querySelector('[data-testid="UserLocation"]');
  if (locEl) meta.location = (locEl.textContent || "").trim();
  const urlEl = column.querySelector('[data-testid="UserUrl"] a, [data-testid="UserUrl"]');
  if (urlEl) {
    const rawHref = urlEl.getAttribute?.("href") || "";
    const safeUrl = safeExternalUrl(rawHref);
    if (safeUrl) {
      meta.website = safeUrl;
      meta.websiteLabel = (urlEl.textContent || "").trim() || safeUrl.replace(/^https?:\/\//, "");
    }
  }

  // Following & Followers counts (classic + fallback link text)
  const lowerH = (meta.handle || "").toLowerCase();
  const followingLink =
    column.querySelector(`a[href$="/following" i]`) ||
    (lowerH ? column.querySelector(`a[href="/${CSS.escape(lowerH)}/following" i]`) : null);
  const followersLink =
    column.querySelector(`a[href$="/verified_followers" i]`) ||
    column.querySelector(`a[href$="/followers" i]`);
  const parseCount = el => {
    if (!el) return "";
    const m = (el.textContent || "").trim().match(/^([\d.,]+[KMB]?)\s+/i);
    return m ? m[1] : "";
  };
  meta.following = parseCount(followingLink);
  meta.followers = parseCount(followersLink);

  // Real native action buttons (forwarded directly on click)
  meta.editBtn = column.querySelector('[data-testid="editProfileButton"]') ||
    Array.from(column.querySelectorAll("a, button")).find(el => !el.closest("article") && /^edit profile$/i.test((el.textContent || "").trim())) ||
    null;

  return meta;
}

// ---------- DEFENSIVE POST EXTRACTOR ----------
function findActionControl(article, kind) {
  if (!article) return null;
  const map = {
    reply: ['[data-testid="reply"]', 'button[aria-label*="Repl" i]'],
    repost: ['[data-testid="retweet"]', '[data-testid="unretweet"]', 'button[aria-label*="Repost" i]', 'button[aria-label*="Retweet" i]'],
    like: ['[data-testid="like"]', '[data-testid="unlike"]', 'button[aria-label*="Like" i]', 'button[aria-label*="Unlike" i]'],
    bookmark: ['[data-testid="bookmark"]', '[data-testid="removeBookmark"]', 'button[aria-label*="Bookmark" i]']
  };
  for (const sel of map[kind] || []) {
    const el = article.querySelector(sel);
    if (el) return el;
  }
  return null;
}

function readActionMeta(btn) {
  if (!btn) return { count: "", active: false };
  const testId = btn.getAttribute("data-testid") || "";
  const aria = btn.getAttribute("aria-label") || "";
  const active = /^(unlike|unretweet|removeBookmark)$/.test(testId) ||
    btn.getAttribute("aria-pressed") === "true" ||
    /^(liked|reposted|bookmarked|unlike|remove bookmark)/i.test(aria);
  let count = "";
  const txt = (btn.textContent || "").trim();
  const m = txt.match(/(\d[\d.,]*[KMB]?)/i) || aria.match(/(\d[\d.,]*[KMB]?)/i);
  if (m && m[1] !== "0") count = m[1];
  return { count, active };
}

function findRealProfileTabs(column, handle) {
  const lowerH = (handle || account || "").toLowerCase();
  const candidates = Array.from(column?.querySelectorAll("a, button") || [])
    .filter(el => !el.closest("article, [data-wo-rec]"));

  const pick = (key, labelRe, hrefSuffix) => {
    const node = candidates.find(el => {
      const href = (el.getAttribute("href") || "").toLowerCase();
      if (hrefSuffix && href === `/${lowerH}${hrefSuffix}`) return true;
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ");
      // New Tailwind X duplicates label inside hidden/active spans ("PostsPosts", "MediaMedia").
      return labelRe.test(txt);
    }) || null;
    if (!node) return null;
    const href = node.tagName === "A" ? safeRelativePath(node.getAttribute("href") || "") : "";
    return { key, label: key === "" ? "Posts" : key === "with_replies" ? "Replies" : key.charAt(0).toUpperCase() + key.slice(1), href, node };
  };

  const found = [
    pick("", /^(posts)+$/i, ""),
    pick("with_replies", /^(replies)+$/i, "/with_replies"),
    pick("reposts", /^(reposts)+$/i, "/reposts"),
    pick("media", /^(media)+$/i, "/media"),
    pick("highlights", /^(highlights)+$/i, "/highlights"),
    pick("likes", /^(likes)+$/i, "/likes")
  ].filter(Boolean);

  if (found.length) return found;
  if (!lowerH) return [];
  return [
    { key: "", label: "Posts", href: `/${lowerH}`, node: null },
    { key: "with_replies", label: "Replies", href: `/${lowerH}/with_replies`, node: null },
    { key: "reposts", label: "Reposts", href: `/${lowerH}/reposts`, node: null },
    { key: "media", label: "Media", href: `/${lowerH}/media`, node: null }
  ];
}

function extractPostsFromColumn(column) {
  if (!column) return [];
  const articles = Array.from(column.querySelectorAll("article"));
  const seen = new Set();
  const list = [];

  for (const article of articles) {
    if (article.querySelector('[data-testid="placementTracking"]')) continue;
    const info = typeof readArticle === "function" ? readArticle(article) : null;
    if (!info || !info.id || seen.has(info.id)) continue;
    seen.add(info.id);

    const timeEl = article.querySelector("time");
    const statusLink =
      timeEl?.closest("a[href*='/status/']") ||
      article.querySelector("a[href*='/status/']") ||
      article.closest?.("li")?.querySelector("a[href*='/status/']");
    const rawHref = statusLink?.getAttribute("href") || "";
    const permalink = safeRelativePath(rawHref) || `/${info.author}/status/${info.id}`;

    const avatarImg =
      article.querySelector('[data-testid="Tweet-User-Avatar"] img') ||
      article.querySelector('img[src*="profile_images"]') ||
      article.closest?.("li")?.querySelector('img[src*="profile_images"]');
    const avatarUrl = avatarImg ? safeImageUrl(avatarImg.currentSrc || avatarImg.src) : "";

    let displayName = info.author;
    const userNameEl = article.querySelector('[data-testid="User-Name"]');
    if (userNameEl) {
      const spans = Array.from(userNameEl.querySelectorAll("span"))
        .map(s => (s.textContent || "").trim())
        .filter(t => t && !t.startsWith("@"));
      if (spans[0]) displayName = spans[0];
    }

    const socialCtx = article.querySelector('[data-testid="socialContext"]');
    const pinned = Boolean(socialCtx && /pinned/i.test(socialCtx.textContent || ""));
    const repostLabel = socialCtx && /repost/i.test(socialCtx.textContent || "") ? (socialCtx.textContent || "").trim() : "";

    const media = [];
    for (const img of article.querySelectorAll('[data-testid="tweetPhoto"] img, img[src*="pbs.twimg.com/media"]')) {
      const url = safeImageUrl(img.currentSrc || img.src);
      if (url && !media.some(m => m.url === url)) {
        media.push({ url, alt: (img.getAttribute("alt") || "").trim() });
      }
    }

    const actions = {
      reply: findActionControl(article, "reply"),
      repost: findActionControl(article, "repost"),
      like: findActionControl(article, "like"),
      bookmark: findActionControl(article, "bookmark")
    };

    list.push({
      id: info.id,
      author: info.author,
      displayName,
      avatarUrl,
      date: info.date,
      timeLabel: timeEl ? (timeEl.textContent || "").trim() : "",
      permalink,
      text: info.text === "Media post" && media.length ? "" : info.text,
      pinned,
      repostLabel,
      media,
      actions,
      articleRef: article
    });
  }
  return list;
}

// ---------- PORTFOLIO RENDERER ----------
function navigateSameTab(path) {
  const safePath = safeRelativePath(path);
  if (!safePath) return;
  const nativeLink = document.querySelector(`a[href="${CSS.escape(safePath)}" i]:not([target="_blank"])`);
  if (nativeLink) nativeLink.click();
  else location.assign(safePath);
}

let portfolioActiveTabKey = "";
let lastPortfolioSignature = "";

function computePortfolioSignature(meta, posts, activeTabKey) {
  return [
    activeTabKey,
    meta.name,
    meta.handle,
    meta.bio,
    meta.following,
    meta.followers,
    meta.bannerUrl,
    meta.avatarUrl,
    document.documentElement.classList.contains("wo-theme-light") ? "l" : "d",
    ...posts.map(p => {
      const r = readActionMeta(p.actions.reply);
      const rp = readActionMeta(p.actions.repost);
      const lk = readActionMeta(p.actions.like);
      const bm = readActionMeta(p.actions.bookmark);
      return `${p.id}:${p.text.length}:${p.media.length}:${r.count}:${rp.count}${rp.active ? "!" : ""}:${lk.count}${lk.active ? "!" : ""}:${bm.active ? "!" : ""}`;
    })
  ].join("|");
}

function renderPortfolio(force = false) {
  portfolioFrame = null;
  if (!portfolioActive || !portfolioColumn) return;

  const isLight = document.documentElement.classList.contains("wo-theme-light");
  portfolioHost.setAttribute("data-theme", isLight ? "light" : "dark");

  const wrap = portfolioRoot.querySelector("#pf-wrap");
  if (!wrap) return;

  const route = WO.classifyRoute(location.pathname, account);
  const meta = extractProfileMeta(portfolioColumn, account);
  const posts = extractPostsFromColumn(portfolioColumn);
  const urlTab = route.profileTab || route.path.split("/")[2] || "";
  const activeTabKey = portfolioActiveTabKey || urlTab;
  const sig = computePortfolioSignature(meta, posts, activeTabKey);
  if (!force && sig === lastPortfolioSignature) return;
  lastPortfolioSignature = sig;

  const frag = document.createDocumentFragment();

  // Top bar
  const topbar = pfEl("div", { class: "topbar" }, [
    pfEl("div", { class: "topbar-left" }, [
      pfEl("button", {
        type: "button",
        class: "pill-btn",
        text: "← Back to writing",
        onClick: () => navigateSameTab("/home")
      })
    ]),
    pfEl("div", { class: "topbar-right" }, [
      pfEl("button", {
        type: "button",
        class: "pill-btn",
        text: "Native X view",
        onClick: () => {
          portfolioBypassedPath = WO.normalizePath(location.pathname);
          teardownPortfolio();
        }
      })
    ])
  ]);
  frag.append(topbar);

  // Header
  const hero = pfEl("section", { class: "hero" });
  const hasBanner = Boolean(meta.bannerUrl);
  if (hasBanner) {
    hero.append(pfEl("div", { class: "banner" }, [
      pfEl("img", { src: meta.bannerUrl, alt: `${meta.name || meta.handle} cover image` })
    ]));
  }

  const avatar = pfEl("div", { class: "avatar" });
  if (meta.avatarUrl) {
    avatar.append(pfEl("img", { src: meta.avatarUrl, alt: `${meta.name || meta.handle} avatar` }));
  } else {
    avatar.textContent = (meta.name || meta.handle || "?").charAt(0).toUpperCase();
  }

  const profileActions = pfEl("div", { class: "profile-actions" });
  if (meta.editBtn) {
    profileActions.append(pfEl("button", {
      type: "button",
      class: "pill-btn",
      text: "Edit profile",
      onClick: () => {
        const before = location.pathname;
        const target = meta.editBtn;
        portfolioBypassedPath = WO.normalizePath(location.pathname);
        teardownPortfolio();
        target.click();
        // Fallback if X's settings link didn't trigger SPA navigation
        setTimeout(() => {
          if (location.pathname === before && target.tagName === "A") {
            const href = safeRelativePath(target.getAttribute("href") || "");
            if (href) location.assign(href);
          }
        }, 180);
      }
    }));
  }

  hero.append(pfEl("div", { class: "identity-row" + (hasBanner ? "" : " no-banner") }, [avatar, profileActions]));

  const textBlock = pfEl("div", { class: "identity-text" + (hasBanner ? "" : " no-banner") });
  textBlock.append(pfEl("h1", { class: "display-name", text: meta.name || (meta.handle ? `@${meta.handle}` : "Your profile") }));
  if (meta.handle) {
    textBlock.append(pfEl("p", { class: "handle", text: `@${meta.handle}` }));
  }
  if (meta.bio) {
    textBlock.append(pfEl("p", { class: "bio", text: meta.bio }));
  }
  if (meta.location || meta.website) {
    const metaRow = pfEl("div", { class: "meta-row" });
    if (meta.location) metaRow.append(pfEl("span", { text: meta.location }));
    if (meta.website) {
      metaRow.append(pfEl("a", {
        href: meta.website,
        target: "_blank",
        rel: "noopener noreferrer",
        text: meta.websiteLabel || meta.website
      }));
    }
    textBlock.append(metaRow);
  }
  if (meta.following || meta.followers) {
    const statsRow = pfEl("div", { class: "stats-row" });
    const hStat = (meta.handle || account || "").toLowerCase();
    if (meta.following) {
      const fNode = pfEl("a", {
        href: hStat ? `/${hStat}/following` : undefined,
        onClick: hStat ? e => { e.preventDefault(); navigateSameTab(`/${hStat}/following`); } : undefined
      }, [pfEl("strong", { text: meta.following }), document.createTextNode("Following")]);
      statsRow.append(fNode);
    }
    if (meta.followers) {
      const flNode = pfEl("a", {
        href: hStat ? `/${hStat}/verified_followers` : undefined,
        onClick: hStat ? e => { e.preventDefault(); navigateSameTab(`/${hStat}/verified_followers`); } : undefined
      }, [pfEl("strong", { text: meta.followers }), document.createTextNode("Followers")]);
      statsRow.append(flNode);
    }
    textBlock.append(statsRow);
  }
  hero.append(textBlock);
  frag.append(hero);

  // Navigation Tabs (wired to X's real <button>/<a> tabs so Media/Posts never break)
  const h = (meta.handle || account || "").toLowerCase();
  const realTabs = findRealProfileTabs(portfolioColumn, h);
  if (realTabs.length) {
    const tabs = pfEl("nav", { class: "tabs", ariaLabel: "Profile sections" }, realTabs.map(t => {
      const isCurrent = activeTabKey === t.key;
      const elNode = pfEl(t.href ? "a" : "button", {
        type: t.href ? undefined : "button",
        href: t.href || undefined,
        text: t.label,
        ariaCurrent: isCurrent ? "page" : undefined,
        onClick: e => {
          e.preventDefault();
          portfolioActiveTabKey = t.key;
          if (t.node && t.node.isConnected) {
            t.node.click();
            setTimeout(() => renderPortfolio(true), 220);
          } else if (t.href) {
            navigateSameTab(t.href);
          }
        }
      });
      return elNode;
    }));
    frag.append(tabs);
  }

  // Feed
  const feed = pfEl("section", { class: "feed", ariaLabel: "Posts" });
  if (!posts.length) {
    const loading = document.readyState !== "complete";
    const empty = pfEl("div", { class: "empty-state" }, [
      pfEl("p", {
        text: loading
          ? "Loading your posts from X…"
          : "No posts loaded on this tab yet. You can load more or switch to the native X view."
      }),
      pfEl("button", {
        type: "button",
        class: "pill-btn",
        text: "Open native X view",
        onClick: () => {
          portfolioBypassedPath = WO.normalizePath(location.pathname);
          teardownPortfolio();
        }
      })
    ]);
    feed.append(empty);
  } else {
    for (const post of posts) {
      const card = pfEl("article", { class: "post" });
      if (post.pinned) {
        card.append(pfEl("div", { class: "pinned-tag", text: "Pinned" }));
      } else if (post.repostLabel) {
        card.append(pfEl("div", { class: "pinned-tag", text: post.repostLabel }));
      }

      const av = pfEl("div", { class: "post-avatar" });
      if (post.avatarUrl) av.append(pfEl("img", { src: post.avatarUrl, alt: "" }));
      const byline = pfEl("div", { class: "post-byline" }, [
        pfEl("strong", { text: post.displayName }),
        pfEl("span", { text: `@${post.author}` }),
        document.createTextNode("·"),
        pfEl("a", {
          href: post.permalink,
          text: post.timeLabel || WO.formatShortDate(post.date) || "View",
          onClick: e => {
            e.preventDefault();
            navigateSameTab(post.permalink);
          }
        })
      ]);
      card.append(pfEl("div", { class: "post-head" }, [av, byline]));

      if (post.text) {
        card.append(pfEl("p", { class: "post-text", text: post.text }));
      }
      if (post.media.length) {
        const mediaGrid = pfEl("div", { class: "post-media" + (post.media.length >= 2 ? " cols-2" : "") });
        for (const m of post.media.slice(0, 4)) {
          mediaGrid.append(pfEl("img", { src: m.url, alt: m.alt || "Post media" }));
        }
        card.append(mediaGrid);
      }

      const actionBar = pfEl("div", { class: "post-actions" });
      const addAction = (kind, label, iconHtml, navigateOnFallback) => {
        const targetBtn = post.actions[kind];
        const info = readActionMeta(targetBtn);
        const btn = pfEl("button", {
          type: "button",
          class: "act" + (info.active ? " active" : ""),
          ariaLabel: label,
          onClick: () => {
            if (kind === "reply" || !targetBtn) {
              if (navigateOnFallback || kind === "reply") navigateSameTab(post.permalink);
              return;
            }
            if (kind === "repost") {
              // On new X, Repost opens a floating menu inside body; switch smoothly to that post
              // if native button doesn't toggle immediately so the user never clicks into nothing.
              const beforeActive = readActionMeta(targetBtn).active;
              targetBtn.click();
              setTimeout(() => {
                const afterActive = readActionMeta(targetBtn).active;
                if (afterActive === beforeActive) {
                  portfolioBypassedPath = WO.normalizePath(location.pathname);
                  teardownPortfolio();
                } else {
                  renderPortfolio(true);
                }
              }, 180);
              return;
            }
            targetBtn.click();
            setTimeout(() => renderPortfolio(true), 200);
          }
        });
        btn.innerHTML = iconHtml;
        if (info.count) btn.append(document.createTextNode(info.count));
        actionBar.append(btn);
      };

      addAction("reply", "Reply", pfSvg.reply, true);
      addAction("repost", "Repost", pfSvg.repost, false);
      addAction("like", "Like", pfSvg.like, false);
      addAction("bookmark", "Bookmark", pfSvg.bookmark, false);

      const openLink = pfEl("a", {
        href: post.permalink,
        class: "act",
        ariaLabel: "Open post and replies",
        onClick: e => {
          e.preventDefault();
          navigateSameTab(post.permalink);
        }
      });
      openLink.innerHTML = pfSvg.open;
      openLink.append(document.createTextNode("Open"));
      actionBar.append(openLink);

      card.append(actionBar);
      feed.append(card);
    }

    feed.append(pfEl("div", { class: "load-more-row" }, [
      pfEl("button", {
        type: "button",
        class: "pill-btn",
        text: "Load older posts",
        onClick: () => {
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
          setTimeout(schedulePortfolioRender, 800);
        }
      })
    ]));
  }
  frag.append(feed);

  const prevScroll = portfolioHost.scrollTop;
  wrap.replaceChildren(frag);
  portfolioHost.scrollTop = prevScroll;
}

function schedulePortfolioRender() {
  if (!portfolioActive || portfolioFrame) return;
  portfolioFrame = requestAnimationFrame(renderPortfolio);
}

function syncPortfolioView(route, activeMain, column) {
  const normPath = WO.normalizePath(location.pathname);
  const shouldShow = Boolean(
    focusEnabled &&
    activeMain &&
    column &&
    route?.profile &&
    portfolioBypassedPath !== normPath
  );

  if (!shouldShow) {
    if (portfolioBypassedPath && portfolioBypassedPath !== normPath) {
      portfolioBypassedPath = "";
    }
    teardownPortfolio();
    return;
  }

  if (!document.body) return;
  portfolioActive = true;
  document.documentElement.classList.add("wo-portfolio-active");
  if (!portfolioHost.isConnected) document.body.append(portfolioHost);

  if (portfolioColumn !== column) {
    portfolioObserver?.disconnect();
    portfolioColumn = column;
    portfolioObserver = new MutationObserver(() => {
      if (!portfolioActive) return;
      clearTimeout(portfolioSyncTimer);
      portfolioSyncTimer = setTimeout(schedulePortfolioRender, 160);
    });
    portfolioObserver.observe(column, { childList: true, subtree: true });
  }
  schedulePortfolioRender();
}

function teardownPortfolio() {
  portfolioActive = false;
  portfolioColumn = null;
  portfolioActiveTabKey = "";
  lastPortfolioSignature = "";
  clearTimeout(portfolioSyncTimer);
  portfolioSyncTimer = null;
  if (portfolioFrame) {
    cancelAnimationFrame(portfolioFrame);
    portfolioFrame = null;
  }
  portfolioObserver?.disconnect();
  portfolioObserver = null;
  document.documentElement.classList.remove("wo-portfolio-active");
  portfolioHost.remove();
}
