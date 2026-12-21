// Pure, dependency-free helpers shared by content scripts and Node tests.
const WO = (() => {
  const URL_WEIGHT = 23;
  const STANDARD_LIMIT = 280;
  const PREMIUM_LIMIT = 25000;
  const URL_REGEX = /https?:\/\/[^\s<>"')\]}]+/gi;

  const SCENES = {
    bookshop: "Rainy Bookshop",
    tram: "Tram & Books",
    cornercafe: "Corner Café",
    lakedesk: "Lakeside Desk",
    teastudy: "Tea & Rain",
    pixelroom: "Pixel Room",
    amalfi: "Amalfi",
    orbit: "Orbit",
    signal: "Signal",
    meadow: "Wildflower",
    abyss: "Abyss",
    night: "Original",
    plain: "Black",
    paper: "Warm Paper",
  };

  const SCENE_FILES = {
    bookshop: "wallpapers/bookshop.jpg",
    tram: "wallpapers/tram.jpg",
    cornercafe: "wallpapers/cornercafe.jpg",
    lakedesk: "wallpapers/lakedesk.jpg",
    teastudy: "wallpapers/teastudy.jpg",
    pixelroom: "wallpapers/pixelroom.jpg",
    amalfi: "wallpapers/amalfi.png",
    orbit: "wallpapers/orbit.png",
    signal: "wallpapers/signal.png",
    meadow: "wallpapers/meadow.png",
    abyss: "wallpapers/abyss.png",
    night: "wallpapers/night.png",
  };

  const DEFAULT_PREFERENCES = {
    theme: "dark", // "dark" | "light"
    wallpaper: "night", // key in SCENES
    fontFamily: "sans", // "sans" | "serif" | "mono"
    fontSize: 17, // 15 | 17 | 19
    editorWidth: "comfortable", // "narrow" | "comfortable" | "wide"
    spacing: "comfortable", // "compact" | "comfortable"
    sidebarWidth: 270, // 220..480
    charLimitMode: "standard", // "standard" (280) | "premium" (25000)
    dailyGoal: 0, // 0 = disabled, or word count goal
    focusMinutes: 25, // default focus timer length
  };

  const EXCLUDED_ROUTES = new Set([
    "/explore",
    "/settings",
    "/notifications",
    "/messages",
    "/login",
    "/logout",
    "/signup",
    "/search",
    "/bookmarks",
    "/lists",
    "/communities",
    "/jobs",
    "/grok",
    "/premium",
    "/verified-choose",
    "/tos",
    "/privacy",
    "/about",
    "/help",
    "/account",
    "/home_settings",
    "/connect_people",
    "/who_to_follow",
    "/topics",
    "/moments",
    "/spaces",
    "/live",
  ]);

  const PROFILE_TABS = new Set([
    "",
    "with_replies",
    "reposts",
    "media",
    "likes",
    "articles",
    "highlights",
  ]);

  const NAMED_ENTITIES = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
  };

  function decodeHtmlEntities(input) {
    if (typeof input !== "string" || !input.includes("&")) return input || "";
    return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (full, entity) => {
      const lower = entity.toLowerCase();
      if (lower.startsWith("#x")) {
        const code = parseInt(lower.slice(2), 16);
        return code >= 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : full;
      }
      if (lower.startsWith("#")) {
        const code = parseInt(lower.slice(1), 10);
        return code >= 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : full;
      }
      return Object.hasOwn(NAMED_ENTITIES, lower)
        ? NAMED_ENTITIES[lower]
        : full;
    });
  }

  function normalizePath(rawPath) {
    if (typeof rawPath !== "string" || !rawPath) return "/";
    let p = rawPath.toLowerCase();
    if (!p.startsWith("/")) p = "/" + p;
    if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
    return p;
  }

  function classifyRoute(rawPath, activeAccount) {
    const path = normalizePath(rawPath);
    const home = path === "/" || path === "/home";
    const thread =
      /^\/(?:\w+|i\/web)\/status\/\d+(?:\/(?:photo|video)\/\d+)?$/.test(path);
    const compose = path === "/compose" || path.startsWith("/compose/");
    const parts = path.split("/");
    const handle = parts[1] || "";
    const tab = parts[2] || "";
    const excluded =
      EXCLUDED_ROUTES.has(path) ||
      path.startsWith("/settings/") ||
      path.startsWith("/messages/") ||
      path.startsWith("/notifications/") ||
      path.startsWith("/explore/") ||
      path.startsWith("/search/") ||
      (path.startsWith("/i/") && !thread);
    const acc =
      typeof activeAccount === "string" ? activeAccount.toLowerCase() : "";
    const profile = Boolean(
      acc && handle === acc && PROFILE_TABS.has(tab) && !excluded,
    );
    const profilePosts = profile && !tab;
    const maybeSkinned =
      !excluded &&
      (home || thread || compose || /^\/[a-z0-9_]{1,15}$/.test(path));
    return {
      path,
      home,
      thread,
      compose,
      profile,
      profilePosts,
      native: profile || thread || compose,
      excluded,
      maybeSkinned,
    };
  }

  function countWeightedChars(text) {
    if (typeof text !== "string" || !text.length) return 0;
    const normalized = text.replace(/\r\n/g, "\n");
    let urlCount = 0;
    const withoutUrls = normalized.replace(URL_REGEX, () => {
      urlCount += 1;
      return "";
    });
    // X weights standard Latin/BMP punctuation at 1 and emoji/CJK/high codepoints at 2.
    let weight = urlCount * URL_WEIGHT;
    for (const ch of withoutUrls) {
      const cp = ch.codePointAt(0);
      if (
        cp <= 0x10ff ||
        (cp >= 0x2000 && cp <= 0x200d) ||
        (cp >= 0x2010 && cp <= 0x201f) ||
        (cp >= 0x2032 && cp <= 0x2037)
      ) {
        weight += 1;
      } else {
        weight += 2;
      }
    }
    return weight;
  }

  function countUrls(text) {
    if (typeof text !== "string" || !text) return 0;
    const matches = text.match(URL_REGEX);
    return matches ? matches.length : 0;
  }

  function countWords(text) {
    if (typeof text !== "string") return 0;
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function getCharLimit(preferences) {
    return preferences?.charLimitMode === "premium"
      ? PREMIUM_LIMIT
      : STANDARD_LIMIT;
  }

  function normalizeTextForCompare(text) {
    if (typeof text !== "string") return "";
    return text
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+/g, " ")
      .trim();
  }

  function deriveTitle(text, fallback = "Untitled draft") {
    if (typeof text !== "string") return fallback;
    const firstLine = text
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.trim())
      .find(Boolean);
    if (!firstLine) return fallback;
    return firstLine.length > 64
      ? firstLine.slice(0, 61).trimEnd() + "…"
      : firstLine;
  }

  function normalizeDraft(row) {
    if (!row || typeof row !== "object" || !row.id) return null;
    const text = typeof row.text === "string" ? row.text : "";
    const legacyDate =
      typeof row.date === "number" && Number.isFinite(row.date)
        ? row.date
        : Date.now();
    const createdAt =
      typeof row.createdAt === "number" && Number.isFinite(row.createdAt)
        ? row.createdAt
        : legacyDate;
    const updatedAt =
      typeof row.updatedAt === "number" && Number.isFinite(row.updatedAt)
        ? row.updatedAt
        : legacyDate;
    const rawTitle = typeof row.title === "string" ? row.title.trim() : "";
    return {
      type: "drafts",
      id: String(row.id),
      title: rawTitle || deriveTitle(text),
      text,
      createdAt,
      updatedAt,
      // Retain `date` synced with updatedAt for backward compatibility with older versions.
      date: updatedAt,
    };
  }

  function createDraftRecord(text, options = {}) {
    const now = typeof options.now === "number" ? options.now : Date.now();
    const id = options.id
      ? String(options.id)
      : typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "d-" + now + "-" + Math.random().toString(36).slice(2, 8);
    const existingCreated =
      typeof options.createdAt === "number" &&
      Number.isFinite(options.createdAt)
        ? options.createdAt
        : now;
    const cleanText = typeof text === "string" ? text : "";
    const customTitle =
      typeof options.title === "string" ? options.title.trim() : "";
    return {
      type: "drafts",
      id,
      title: customTitle || deriveTitle(cleanText),
      text: cleanText,
      createdAt: existingCreated,
      updatedAt: now,
      date: now,
    };
  }

  function normalizeThread(row) {
    if (!row || typeof row !== "object" || !row.id) return null;
    if (row.type !== "threadDrafts") return null;
    const now = Date.now();
    const createdAt =
      typeof row.createdAt === "number" && Number.isFinite(row.createdAt)
        ? row.createdAt
        : typeof row.date === "number"
          ? row.date
          : now;
    const updatedAt =
      typeof row.updatedAt === "number" && Number.isFinite(row.updatedAt)
        ? row.updatedAt
        : createdAt;
    const rawPosts = Array.isArray(row.posts) ? row.posts : [];
    const posts = rawPosts.map((p, i) => ({
      id: p && p.id ? String(p.id) : "p-" + i + "-" + createdAt,
      text:
        typeof p === "string" ? p : typeof p?.text === "string" ? p.text : "",
    }));
    if (!posts.length) posts.push({ id: "p-0-" + createdAt, text: "" });
    const rawTitle = typeof row.title === "string" ? row.title.trim() : "";
    return {
      type: "threadDrafts",
      id: String(row.id),
      title: rawTitle || deriveTitle(posts[0].text, "Untitled thread"),
      posts,
      createdAt,
      updatedAt,
      date: updatedAt,
    };
  }

  function createThreadRecord(options = {}) {
    const now = typeof options.now === "number" ? options.now : Date.now();
    const id = options.id
      ? String(options.id)
      : typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "t-" + now + "-" + Math.random().toString(36).slice(2, 8);
    const posts =
      Array.isArray(options.posts) && options.posts.length
        ? options.posts.map((p, i) => ({
            id: p?.id
              ? String(p.id)
              : "p-" +
                i +
                "-" +
                now +
                "-" +
                Math.random().toString(36).slice(2, 6),
            text:
              typeof p === "string"
                ? p
                : typeof p?.text === "string"
                  ? p.text
                  : "",
          }))
        : [{ id: "p-0-" + now, text: "" }];
    const customTitle =
      typeof options.title === "string" ? options.title.trim() : "";
    return {
      type: "threadDrafts",
      id,
      title: customTitle || deriveTitle(posts[0].text, "Untitled thread"),
      posts,
      createdAt:
        typeof options.createdAt === "number" ? options.createdAt : now,
      updatedAt: now,
      date: now,
    };
  }

  function normalizePreferences(raw, legacy = {}) {
    const src = raw && typeof raw === "object" ? raw : {};
    const theme = src.theme === "light" ? "light" : "dark";
    const candidateWallpaper =
      src.wallpaper ?? legacy.wallpaper ?? DEFAULT_PREFERENCES.wallpaper;
    const wallpaper = Object.hasOwn(SCENES, candidateWallpaper)
      ? candidateWallpaper
      : "night";
    const fontFamily = ["sans", "serif", "mono"].includes(src.fontFamily)
      ? src.fontFamily
      : "sans";
    const fontSize = [15, 17, 19].includes(Number(src.fontSize))
      ? Number(src.fontSize)
      : 17;
    const editorWidth = ["narrow", "comfortable", "wide"].includes(
      src.editorWidth,
    )
      ? src.editorWidth
      : "comfortable";
    const spacing = ["compact", "comfortable"].includes(src.spacing)
      ? src.spacing
      : "comfortable";
    const rawWidth = Number(
      src.sidebarWidth ??
        legacy.sidebarWidth ??
        DEFAULT_PREFERENCES.sidebarWidth,
    );
    const sidebarWidth = Number.isFinite(rawWidth)
      ? Math.max(220, Math.min(480, Math.round(rawWidth)))
      : 270;
    const charLimitMode =
      src.charLimitMode === "premium" ? "premium" : "standard";
    const rawGoal = Number(src.dailyGoal ?? 0);
    const dailyGoal =
      Number.isFinite(rawGoal) && rawGoal >= 0
        ? Math.min(50000, Math.round(rawGoal))
        : 0;
    const rawFocus = Number(src.focusMinutes ?? 25);
    const focusMinutes =
      Number.isFinite(rawFocus) && rawFocus >= 5
        ? Math.min(180, Math.round(rawFocus))
        : 25;
    return {
      theme,
      wallpaper,
      fontFamily,
      fontSize,
      editorWidth,
      spacing,
      sidebarWidth,
      charLimitMode,
      dailyGoal,
      focusMinutes,
    };
  }

  function parseArchiveSource(source, expectedAccount = "") {
    if (typeof source !== "string" || !source.trim()) {
      throw new Error("Empty archive file.");
    }
    const stripped = source
      .replace(/^\uFEFF/, "")
      .replace(/^\s*window\.YTD\.tweets?\.part\d+\s*=\s*/, "")
      .trim()
      .replace(/;$/, "");
    let rows;
    try {
      rows = JSON.parse(stripped);
    } catch {
      throw new Error(
        "Invalid JSON structure. Select data/tweets.js or tweets-part files.",
      );
    }
    if (!Array.isArray(rows)) {
      throw new Error("Archive file does not contain a tweet array.");
    }
    const acc =
      typeof expectedAccount === "string" ? expectedAccount.toLowerCase() : "";
    const posts = [];
    let skipped = 0;
    for (const item of rows) {
      const tweet = item && typeof item === "object" ? item.tweet : null;
      if (!tweet || typeof tweet !== "object") {
        skipped += 1;
        continue;
      }
      if (
        tweet.in_reply_to_status_id_str ||
        tweet.in_reply_to_status_id ||
        tweet.in_reply_to_user_id_str ||
        tweet.in_reply_to_user_id ||
        tweet.in_reply_to_screen_name ||
        tweet.retweeted_status ||
        (typeof tweet.full_text === "string" && /^RT @/i.test(tweet.full_text))
      ) {
        skipped += 1;
        continue;
      }
      const tweetHandle =
        typeof tweet.user?.screen_name === "string"
          ? tweet.user.screen_name.toLowerCase()
          : "";
      if (acc && tweetHandle && tweetHandle !== acc) {
        skipped += 1;
        continue;
      }
      const id = String(tweet.id_str || tweet.id || "");
      if (!/^\d+$/.test(id)) {
        skipped += 1;
        continue;
      }
      const rawText =
        typeof tweet.full_text === "string" && tweet.full_text.length
          ? decodeHtmlEntities(tweet.full_text)
          : "Media post";
      const parsedDate = Date.parse(tweet.created_at);
      const entry = {
        id,
        type: "threads",
        original: true,
        archive: true,
        verified: true,
        source: "archived",
        date: Number.isFinite(parsedDate) ? parsedDate : 0,
        text: rawText,
      };
      if (acc) entry.author = acc;
      posts.push(entry);
    }
    return { posts, skipped };
  }

  function safeFilename(name, ext = "txt") {
    const cleaned = String(name || "untitled")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    return (cleaned || "untitled") + "." + ext.replace(/^\./, "");
  }

  function formatDraftTxt(draft) {
    const d = normalizeDraft(draft);
    if (!d) return "";
    return d.text;
  }

  function formatDraftMarkdown(draft) {
    const d = normalizeDraft(draft);
    if (!d) return "";
    const created = new Date(d.createdAt).toISOString();
    const updated = new Date(d.updatedAt).toISOString();
    return `# ${d.title}\n\n> Created: ${created}  \n> Updated: ${updated}\n\n${d.text}\n`;
  }

  function formatAllDraftsMarkdown(drafts) {
    const list = drafts
      .map(normalizeDraft)
      .filter(Boolean)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const header = `# X Writing Studio — Drafts\n\nExported: ${new Date().toISOString()} (${list.length} drafts)\n`;
    if (!list.length) return header + "\n_No drafts._\n";
    return (
      header +
      "\n" +
      list
        .map((d) => {
          const updated = new Date(d.updatedAt).toISOString();
          return `---\n\n## ${d.title}\n\n*Updated: ${updated}*\n\n${d.text}\n`;
        })
        .join("\n")
    );
  }

  function formatThreadMarkdown(thread) {
    const t = normalizeThread(thread);
    if (!t) return "";
    const header = `# ${t.title}\n\n> Thread (${t.posts.length} posts) · Updated: ${new Date(t.updatedAt).toISOString()}\n`;
    const body = t.posts
      .map((p, idx) => `### ${idx + 1}/${t.posts.length}\n\n${p.text}\n`)
      .join("\n");
    return header + "\n" + body;
  }

  function buildBackup({ account, items, preferences, focusEnabled }) {
    const drafts = [];
    const threadDrafts = [];
    const posts = [];
    for (const row of Object.values(items || {})) {
      if (!row || typeof row !== "object") continue;
      if (row.type === "drafts") {
        const d = normalizeDraft(row);
        if (d) drafts.push(d);
      } else if (row.type === "threadDrafts") {
        const t = normalizeThread(row);
        if (t) threadDrafts.push(t);
      } else if (row.type === "threads" && row.original) {
        const entry = {
          type: "threads",
          original: true,
          id: String(row.id),
          text: String(row.text || ""),
          date: Number.isFinite(row.date) ? row.date : 0,
          archive: Boolean(row.archive),
          published: Boolean(row.published),
          verified: Boolean(row.verified),
          source:
            row.source ||
            (row.archive
              ? "archived"
              : row.published
                ? "published"
                : "observed"),
        };
        if (typeof row.author === "string" && row.author) {
          entry.author = row.author.toLowerCase();
        }
        posts.push(entry);
      }
    }
    return {
      format: "x-writing-studio-backup",
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      account: account || "",
      focusEnabled: typeof focusEnabled === "boolean" ? focusEnabled : true,
      preferences: normalizePreferences(preferences),
      data: { drafts, threadDrafts, posts },
    };
  }

  function validateBackup(raw) {
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        return { ok: false, error: "File is not valid JSON." };
      }
    }
    const validFormats = new Set([
      "x-writing-studio-backup",
      "write-only-for-x-backup",
    ]);
    if (!raw || typeof raw !== "object" || !validFormats.has(raw.format)) {
      return {
        ok: false,
        error:
          "Unrecognized backup format. Choose an X Writing Studio backup JSON file.",
      };
    }
    if (!raw.data || typeof raw.data !== "object") {
      return { ok: false, error: "Backup is missing its data section." };
    }
    const drafts = [];
    if (Array.isArray(raw.data.drafts)) {
      for (const item of raw.data.drafts) {
        const d = normalizeDraft(item);
        if (d && !/[\\/:*?"<>|]/.test(d.id)) drafts.push(d);
      }
    }
    const threadDrafts = [];
    if (Array.isArray(raw.data.threadDrafts)) {
      for (const item of raw.data.threadDrafts) {
        const t = normalizeThread(item);
        if (t && !/[\\/:*?"<>|]/.test(t.id)) threadDrafts.push(t);
      }
    }
    const posts = [];
    if (Array.isArray(raw.data.posts)) {
      for (const item of raw.data.posts) {
        if (
          !item ||
          typeof item !== "object" ||
          !/^\d+$/.test(String(item.id || ""))
        )
          continue;
        const entry = {
          type: "threads",
          original: true,
          id: String(item.id),
          text: typeof item.text === "string" ? item.text : "",
          date:
            typeof item.date === "number" && Number.isFinite(item.date)
              ? item.date
              : 0,
          archive: Boolean(item.archive),
          published: Boolean(item.published),
          verified: Boolean(item.verified),
          source: ["archived", "published", "observed"].includes(item.source)
            ? item.source
            : item.archive
              ? "archived"
              : item.published
                ? "published"
                : "observed",
        };
        if (typeof item.author === "string" && item.author) {
          entry.author = item.author.toLowerCase();
        }
        posts.push(entry);
      }
    }
    const preferences =
      raw.preferences && typeof raw.preferences === "object"
        ? normalizePreferences(raw.preferences)
        : null;
    const focusEnabled =
      typeof raw.focusEnabled === "boolean" ? raw.focusEnabled : null;
    return {
      ok: true,
      backup: {
        schemaVersion: Number(raw.schemaVersion) || 1,
        account:
          typeof raw.account === "string" ? raw.account.toLowerCase() : "",
        exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : "",
        preferences,
        focusEnabled,
        drafts,
        threadDrafts,
        posts,
      },
    };
  }

  function startOfWeekTs(nowMs = Date.now()) {
    const d = new Date(nowMs);
    const day = d.getDay(); // 0 = Sun
    const diff = day === 0 ? 6 : day - 1; // Monday start
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - diff);
    return d.getTime();
  }

  function startOfDayTs(nowMs = Date.now()) {
    const d = new Date(nowMs);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function computeActivityBuckets(records, days = 14, nowMs = Date.now()) {
    const buckets = [];
    const todayStart = startOfDayTs(nowMs);
    const dayMs = 86400000;
    const map = new Map();
    for (let i = days - 1; i >= 0; i--) {
      const ts = todayStart - i * dayMs;
      const d = new Date(ts);
      const label = d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
      const entry = { ts, label, count: 0 };
      buckets.push(entry);
      map.set(ts, entry);
    }
    for (const row of records || []) {
      const t = row.updatedAt || row.createdAt || row.date;
      if (typeof t !== "number" || !Number.isFinite(t) || t <= 0) continue;
      const bucketTs = startOfDayTs(t);
      const entry = map.get(bucketTs);
      if (entry) entry.count += 1;
    }
    return buckets;
  }

  function formatRelativeTime(ts, nowMs = Date.now()) {
    if (typeof ts !== "number" || !Number.isFinite(ts) || ts <= 0) return "";
    const diffSec = Math.max(0, Math.round((nowMs - ts) / 1000));
    if (diffSec < 10) return "just now";
    if (diffSec < 60) return diffSec + "s ago";
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return diffMin + "m ago";
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return diffHr + "h ago";
    const diffDay = Math.round(diffHr / 24);
    if (diffDay < 7) return diffDay + "d ago";
    return formatShortDate(ts);
  }

  function formatShortDate(ts) {
    if (!ts || !Number.isFinite(ts) || ts <= 0) return "";
    return new Date(ts).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatClock(ts) {
    if (!ts || !Number.isFinite(ts)) return "";
    return new Date(ts).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return String(m).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
  }

  function postSource(row) {
    if (!row || row.type !== "threads") return "";
    if (row.source === "published" || row.published) return "published";
    if (row.source === "archived" || row.archive) return "archived";
    return "observed";
  }

  function compareSnowflakeIds(a, b) {
    const idA = String(a || "");
    const idB = String(b || "");
    if (!/^\d+$/.test(idA) || !/^\d+$/.test(idB)) return 0;
    if (idA.length !== idB.length) return idB.length - idA.length;
    if (idA === idB) return 0;
    return idB > idA ? 1 : -1;
  }

  // Sort posts newest-first using timestamps when both exist, falling back to
  // X Snowflake ID order so posts without <time> never invert to oldest-first.
  function comparePostsNewestFirst(a, b) {
    const tA = Number(a?.date) || 0;
    const tB = Number(b?.date) || 0;
    if (tA > 0 && tB > 0 && tB !== tA) return tB - tA;
    const idCmp = compareSnowflakeIds(a?.id, b?.id);
    if (idCmp !== 0) return idCmp;
    return tB - tA;
  }

  function isVerifiedMyPost(row, activeAccount) {
    if (!row || typeof row !== "object") return false;
    if (row.type !== "threads" || row.original !== true) return false;
    if (!/^\d+$/.test(String(row.id || ""))) return false;
    if (row.repost === true || row.reply === true) return false;
    if (/^RT @[A-Za-z0-9_]+:/i.test(String(row.text || ""))) return false;
    const acc =
      typeof activeAccount === "string" ? activeAccount.toLowerCase() : "";
    if (!acc) return false;
    if (typeof row.author === "string" && row.author.trim()) {
      if (row.author.trim().toLowerCase() !== acc) return false;
    }
    const src = postSource(row);
    if (src === "published" || src === "archived") return true;
    // Legacy observed entries lack author/verified metadata and may have been
    // captured from another profile, a repost, or a quoted link before the fix.
    return src === "observed" && row.verified === true;
  }

  return {
    URL_WEIGHT,
    STANDARD_LIMIT,
    PREMIUM_LIMIT,
    SCENES,
    SCENE_FILES,
    DEFAULT_PREFERENCES,
    EXCLUDED_ROUTES,
    decodeHtmlEntities,
    normalizePath,
    classifyRoute,
    countWeightedChars,
    countUrls,
    countWords,
    getCharLimit,
    normalizeTextForCompare,
    deriveTitle,
    normalizeDraft,
    createDraftRecord,
    normalizeThread,
    createThreadRecord,
    normalizePreferences,
    parseArchiveSource,
    safeFilename,
    formatDraftTxt,
    formatDraftMarkdown,
    formatAllDraftsMarkdown,
    formatThreadMarkdown,
    buildBackup,
    validateBackup,
    startOfWeekTs,
    startOfDayTs,
    computeActivityBuckets,
    formatRelativeTime,
    formatShortDate,
    formatClock,
    formatDuration,
    postSource,
    isVerifiedMyPost,
    comparePostsNewestFirst,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = WO;
}
