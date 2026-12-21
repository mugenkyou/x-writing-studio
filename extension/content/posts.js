// Read the outer post's byline. Supports both classic data-testid X and new Tailwind X.
function readArticle(post) {
  if (!post) return null;
  if (post.querySelector('[data-testid="placementTracking"]')) return null;
  const userNameEl = post.querySelector('[data-testid="User-Name"]');
  const times = post.querySelectorAll("time");
  let time = userNameEl?.querySelector("time") || null;
  if (!time) {
    for (const t of times) {
      if (!t.closest?.('div[role="link"]')) { time = t; break; }
    }
  }
  const timeLink =
    time?.closest?.("a[href*='/status/']") ||
    post.querySelector("a[href*='/status/']") ||
    post.closest?.("li")?.querySelector("a[href*='/status/']");
  const rawPath = timeLink?.pathname || timeLink?.getAttribute?.("href") || "";
  const match = rawPath.match(/^\/(\w+)\/status\/(\d+)/);
  if (!match) return null;
  const author = match[1].toLowerCase();
  if (userNameEl) {
    const handle = userNameEl.querySelector('a[href^="/"]')?.pathname?.split("/")[1];
    if (handle && handle.toLowerCase() !== author) return null;
  }
  const classicText = post.querySelector('[data-testid="tweetText"]');
  let text = "";
  if (classicText && !classicText.closest?.('div[role="link"]')) {
    text = (classicText.textContent || "").trim();
  } else if (!classicText) {
    // New Tailwind X DOM has no data-testid="tweetText": read outer [lang] text node.
    const langNodes = post.querySelectorAll("[lang]");
    for (const node of langNodes) {
      if (node.closest?.('button, [role="group"], time, nav, div[role="link"]')) continue;
      const t = (node.textContent || "").trim();
      if (t) { text = t; break; }
    }
  }
  const parsedDate = time?.dateTime ? Date.parse(time.dateTime) : NaN;
  return {
    author,
    id: match[2],
    date: Number.isFinite(parsedDate) ? parsedDate : Date.now(),
    text: text || "Media post"
  };
}

// Check only reply-context markers outside the post body so original posts
// that happen to mention "Replying to @someone" are never filtered out.
function isReply(post) {
  if (!post) return false;
  if (post.querySelector('[data-testid="replyingTo"], [data-testid="tweetReplyContext"]')) {
    return true;
  }
  const nodes = post.querySelectorAll("div, span");
  for (const node of nodes) {
    if (node.closest('[data-testid="tweetText"], div[role="link"], button, [role="group"]')) continue;
    if (node.children.length > 2) continue;
    const txt = (node.textContent || "").trim();
    if (/^Replying to\s+@/i.test(txt)) return true;
  }
  return false;
}

// Recommendation headings X injects inside primaryColumn on profile pages.
const REC_HEADING_RE = /^(who to follow|you might like|suggested for you|suggested accounts|recommended profiles|discover more|topics to follow|more to explore|creators to follow|subscribe to premium|get verified|find people to follow)$/i;
const PROMO_TEXT_RE = /^(upgrade to premium|boost your post|promote your post|unlock more on x)$/i;

function isProtectedProfileNode(node) {
  if (!node) return true;
  return Boolean(
    node.querySelector?.(
      'article, [data-testid="UserName"], [data-testid="UserDescription"], [data-testid="UserProfileHeader_Items"], [data-testid="editProfileButton"], [role="tablist"], a[href$="/header_photo"]'
    )
  );
}

function isRecommendationCell(cell) {
  if (!cell || cell.hasAttribute("data-wo-rec") || isProtectedProfileNode(cell)) return false;
  if (cell.querySelector('[data-testid="placementTracking"], [data-testid="UserCell"], a[href*="/i/connect_people"], a[href*="/connect_people"], a[href*="/who_to_follow"]')) {
    return true;
  }
  const headings = cell.querySelectorAll('h2, h3, [role="heading"], span, div');
  for (const h of headings) {
    if (h.children.length > 2) continue;
    const text = (h.textContent || "").trim();
    if (!text || text.length > 48) continue;
    if (REC_HEADING_RE.test(text) || PROMO_TEXT_RE.test(text)) return true;
  }
  return false;
}

function isFollowSuggestionTail(cell) {
  if (!cell || isProtectedProfileNode(cell)) return false;
  if (cell.querySelector('[data-testid="UserCell"], a[href*="/i/connect_people"], a[href*="/connect_people"], a[href*="/who_to_follow"], button[aria-label^="Follow " i]')) {
    return true;
  }
  const txt = (cell.textContent || "").trim();
  return /^show more$/i.test(txt) && Boolean(cell.querySelector("a, button"));
}

function hideProfileRecommendations(column) {
  if (!column || !focusEnabled) return;
  const route = WO.classifyRoute(location.pathname, account);
  if (!route.profile && !route.anyProfile) return;

  // 1. Hide classic aside/sidebar recommendation modules inside column.
  for (const aside of column.querySelectorAll('aside, [aria-label*="Who to follow" i], [aria-label*="Recommended" i], [aria-label*="You might like" i]')) {
    if (!isProtectedProfileNode(aside) && !aside.hasAttribute("data-wo-rec")) {
      aside.setAttribute("data-wo-rec", "");
    }
  }

  // 2. Scan virtualized feed cells:
  //    - Classic X uses [data-testid="cellInnerDiv"]
  //    - New Tailwind X wraps each post and each "Who to follow" module in <ul><li>!
  let cells = Array.from(column.querySelectorAll('[data-testid="cellInnerDiv"]'));
  if (!cells.length) {
    const candidates = new Set();
    for (const el of column.querySelectorAll('h2, h3, [role="heading"], a[href*="/connect_people"], a[href*="/who_to_follow"], [data-testid="UserCell"], [data-testid="placementTracking"]')) {
      const li = el.closest("li");
      if (li && column.contains?.(li)) {
        candidates.add(li);
        continue;
      }
      const container = el.closest('section > div > div, div[style*="transform"]') || el.parentElement;
      if (container && container !== column && container.tagName !== "MAIN" && container.tagName !== "SECTION" && container.tagName !== "UL") {
        candidates.add(container);
      }
    }
    cells = Array.from(candidates);
  }

  for (const cell of cells) {
    if (cell.hasAttribute("data-wo-rec")) continue;
    if (!isRecommendationCell(cell)) continue;
    cell.setAttribute("data-wo-rec", "");

    // On classic X, consecutive suggestion rows / "Show more" sit as sibling cells.
    // On new Tailwind X, the entire module already lives inside one <li>.
    if (cell.tagName === "LI") continue;
    let next = cell.nextElementSibling;
    let steps = 0;
    while (next && steps < 10) {
      if (isProtectedProfileNode(next)) break;
      if (next.hasAttribute("data-wo-rec") || isFollowSuggestionTail(next)) {
        next.setAttribute("data-wo-rec", "");
        next = next.nextElementSibling;
        steps += 1;
      } else {
        break;
      }
    }
  }
}

// Inspect new profile cards once per frame.
let profileColumn = null;
const pendingPosts = new Set();
let pendingRecsScan = false;
let profileFrame = null;
const profileObserver = new MutationObserver(records => {
  if (!focusEnabled) return;
  for (const record of records) {
    const parent = record.target;
    if (parent.closest?.('button, [role="group"], video, time')) continue;
    if (parent.closest?.("[data-wo-rec]")) continue;
    const article = parent.closest?.("article");
    if (article) {
      if (loaded) pendingPosts.add(article);
      continue;
    }
    for (const node of record.addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      if (node.matches("article")) {
        if (loaded) pendingPosts.add(node);
      } else {
        const arts = node.querySelectorAll("article");
        if (arts.length && loaded) {
          for (const post of arts) pendingPosts.add(post);
        }
        // Any non-article insertion might be a Who to follow / Suggested block.
        pendingRecsScan = true;
      }
    }
  }
  if ((!pendingPosts.size && !pendingRecsScan) || profileFrame) return;
  profileFrame = requestAnimationFrame(() => {
    profileFrame = null;
    if (focusEnabled) {
      if (loaded && pendingPosts.size) collectThreads(pendingPosts);
      if (pendingRecsScan && profileColumn) hideProfileRecommendations(profileColumn);
    }
    pendingPosts.clear();
    pendingRecsScan = false;
  });
});

function watchProfile(column) {
  if (column === profileColumn) return;
  profileObserver.disconnect();
  pendingPosts.clear();
  pendingRecsScan = false;
  if (profileFrame) {
    cancelAnimationFrame(profileFrame);
    profileFrame = null;
  }
  profileColumn = column;
  if (!column || !focusEnabled) return;
  profileObserver.observe(column, { childList: true, subtree: true });
  if (loaded) collectThreads(column.querySelectorAll("article"));
  hideProfileRecommendations(column);
}

// X clears the Home editor before its confirmation appears. Keep text in memory
// only until X supplies a permalink or renders the matching published post.
let pendingPublish = null;
let publishTimeout = null;
const publishObserver = new MutationObserver(records => {
  if (!focusEnabled || !pendingPublish || !currentComposer?.isConnected ||
      !WO.classifyRoute(location.pathname, account).home) {
    return stopPublishWatch();
  }
  for (const record of records) {
    for (const node of record.addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const alertSel = '[data-testid="toast"], [role="alert"], [role="status"]';
      const toast = node.closest(alertSel) || node.querySelector(alertSel);
      if (toast && /failed|not sent|wasn.?t sent|couldn.?t send|something went wrong/i.test(toast.textContent || "")) {
        return stopPublishWatch();
      }
      const link = toast?.querySelector('a[href*="/status/"]');
      const match = link?.pathname?.match(/^\/(\w+|i\/web)\/status\/(\d+)\/?$/i);
      if (match && link.origin === location.origin && !link.closest("article")) {
        const author = match[1].toLowerCase();
        if ([account, "i", "i/web"].includes(author)) {
          return rememberPublished(match[2]);
        }
      }

      const post = node.closest("article") || node.querySelector("article");
      if (!post || !currentColumn?.contains(post)) continue;
      const entry = readArticle(post);
      if (entry?.author === account && entry.date >= pendingPublish.date - 2000 &&
          WO.normalizeTextForCompare(entry.text) === WO.normalizeTextForCompare(pendingPublish.text) &&
          !isReply(post)) {
        return rememberPublished(entry.id);
      }
    }
  }
});

function stopPublishWatch() {
  publishObserver.disconnect();
  clearTimeout(publishTimeout);
  publishTimeout = null;
  pendingPublish = null;
}

function rememberPublished(id) {
  if (!pendingPublish) return;
  const { author, text, date } = pendingPublish;
  stopPublishWatch();
  if (author !== account) return;
  const row = {
    type: "threads",
    original: true,
    published: true,
    source: "published",
    id,
    text,
    date
  };
  const key = keyFor(row);
  if (!items[key] || !items[key].published) {
    store.set({ [key]: row }).catch(() => {});
  }
}

function watchPublish() {
  const target = editor();
  if (!focusEnabled || !target || !account || postButton?.matches(':disabled,[aria-disabled="true"]')) return;
  stopPublishWatch();
  pendingPublish = { author: account, text: readEditorText(target).trim() || "Media post", date: Date.now() };
  publishObserver.observe(document.body, { childList: true, subtree: true });
  publishTimeout = setTimeout(stopPublishWatch, 30000);
}

document.addEventListener("click", event => {
  if (!focusEnabled) return;
  const btn = event.target.closest?.('[data-write-only="form"] button, [data-write-only="form"] [role="button"]');
  if (!btn || btn.id === "wo-save" || btn.classList?.contains("wo-mini-btn")) return;
  if (btn.matches('[data-testid="tweetButtonInline"], [data-testid="tweetButton"], button[type="submit"]') ||
      /^(post|tweet)$/i.test((btn.textContent || "").trim())) {
    watchPublish();
  }
}, true);

document.addEventListener("keydown", event => {
  if (!focusEnabled) return;
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey) &&
      event.target.closest?.('[data-write-only="form"] [contenteditable="true"], [data-write-only="form"] textarea')) {
    watchPublish();
  }
}, true);
