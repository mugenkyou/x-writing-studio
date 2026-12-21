// Orchestrate focus mode state, zero-flicker initialization, SPA routing, and clean teardown.
const root = document.documentElement;
let currentMain = null;
let currentComposer = null;
let currentPath = "";
let currentColumn = null;
let marked = [];
let accountNode = null;
let editorNode = null;
let postButton = null;
let scheduled = false;
let focusInitialized = false;

// Brief transition shield for SPA navigation between skinned views.
// Never trap the user on a blank screen: hard-cap at 1500ms and clear on errors.
let transitionTimer = null;
let previousArticle = null;

function finishTransition() {
  clearTimeout(transitionTimer);
  transitionTimer = null;
  previousArticle = null;
  root.classList.remove("wo-loading", "wo-thread-loading");
  host.removeAttribute("data-loading");
}

function startTransition() {
  if (!focusEnabled) return;
  const route = WO.classifyRoute(location.pathname, account);
  if (!route.home && !route.native) return;
  clearTimeout(transitionTimer);
  root.classList.add("wo-loading");
  root.classList.toggle("wo-thread-loading", route.thread);
  host.setAttribute("data-loading", "");
  transitionTimer = setTimeout(finishTransition, 1500);
}

const fallback = document.createElement("div");
fallback.id = "write-only-open";
const fallbackOpen = document.createElement("a");
fallbackOpen.href = "/compose/post";
fallbackOpen.textContent = "Write a post";
const fallbackOff = document.createElement("button");
fallbackOff.type = "button";
fallbackOff.textContent = "Show normal X";
fallbackOff.addEventListener("click", () => requestToggleFocus(false));
fallback.append(fallbackOpen, fallbackOff);

function findProfileLink() {
  const direct =
    document.querySelector('a[data-testid="AppTabBar_Profile_Link"]') ||
    document.querySelector(
      'a[aria-label="Profile" i][href^="/"], a[aria-label="My profile" i][href^="/"]',
    );
  if (direct) return direct;
  const navLinks = document.querySelectorAll('nav a[href^="/"]');
  for (const a of navLinks) {
    const label = (a.getAttribute("aria-label") || a.textContent || "").trim();
    if (/^profile$/i.test(label)) return a;
  }
  return null;
}

function findPrimaryColumn(main) {
  if (!main) return null;
  return (
    main.querySelector('[data-testid="primaryColumn"]') ||
    main.firstElementChild ||
    main
  );
}

function findComposer(column) {
  if (!column) return null;
  const ed =
    column.querySelector('[data-testid="tweetTextarea_0"]') ||
    column.querySelector('[role="textbox"][contenteditable="true"]') ||
    column.querySelector(
      'textarea[aria-label*="What" i], textarea[placeholder*="What" i], textarea',
    );
  if (!ed || ed.closest?.("article, [role='dialog']")) return null;
  // Walk upward until we enclose the matching Post button (works for both classic & new X DOMs).
  let form = ed.parentElement;
  while (form && form !== column && form.tagName !== "MAIN") {
    if (form.querySelector("article")) return null;
    const btn = findPostButton(form);
    if (btn) return form;
    form = form.parentElement;
  }
  return null;
}

function markChromeSiblings(main) {
  if (!main) return;
  // Hide distracting left rail / right sidebar / floating nav siblings on new X DOMs.
  let node = main;
  while (
    node &&
    node.parentElement &&
    node.parentElement !== document.body &&
    node.parentElement !== root
  ) {
    for (const sib of node.parentElement.children) {
      if (
        sib === node ||
        sib === host ||
        sib.tagName === "SCRIPT" ||
        sib.tagName === "STYLE"
      )
        continue;
      if (sib.matches?.('[role="dialog"], [data-testid="toast"]')) continue;
      sib.setAttribute("data-wo-chrome", "");
    }
    node = node.parentElement;
  }
  if (node && node.parentElement === document.body) {
    for (const sib of document.body.children) {
      if (
        sib === node ||
        sib === host ||
        sib.tagName === "SCRIPT" ||
        sib.tagName === "STYLE"
      )
        continue;
      if (sib.matches?.('[role="dialog"], [data-testid="toast"], [aria-live]'))
        continue;
      if (sib.matches?.('header, nav, aside, [data-testid="sidebarColumn"]')) {
        sib.setAttribute("data-wo-chrome", "");
      }
    }
  }
}

function stripInjectedAttributes() {
  for (const element of marked) element.removeAttribute("data-write-only");
  marked = [];
  for (const node of document.querySelectorAll("[data-wo-surface], [data-wo-reply], [data-wo-reply-wrap], [data-wo-excluded], [data-wo-excluded-cell], [data-wo-rec], [data-wo-chrome]")) {
    node.removeAttribute("data-wo-surface");
    node.removeAttribute("data-wo-reply");
    node.removeAttribute("data-wo-reply-wrap");
    node.removeAttribute("data-wo-excluded");
    node.removeAttribute("data-wo-excluded-cell");
    node.removeAttribute("data-wo-rec");
    node.removeAttribute("data-wo-chrome");
  }
}

function teardownFocus() {
  finishTransition();
  surfaceObserver.disconnect();
  accountObserver.disconnect();
  if (typeof watchProfile === "function") watchProfile(null);
  if (typeof teardownPortfolio === "function") teardownPortfolio();
  if (typeof stopPublishWatch === "function") stopPublishWatch();
  if (typeof detachComposerUI === "function") detachComposerUI();
  stripInjectedAttributes();
  fallback.remove();
  if (currentMain) currentMain.style.removeProperty("--write-only-scene");
  currentMain = null;
  currentComposer = null;
  currentColumn = null;
  editorNode = null;
  postButton = null;
  accountNode = null;
  root.classList.remove(
    "write-only-home",
    "wo-native",
    "wo-profile",
    "wo-portfolio-active",
    "wo-expanded",
    "wo-resizing",
  );
  showPanel(null);
}

function setFocusMode(next) {
  focusInitialized = true;
  const enabled = Boolean(next);
  const changed = enabled !== focusEnabled;
  focusEnabled = enabled;
  if (typeof setFocusSwitchUI === "function") setFocusSwitchUI(enabled);
  if (!enabled) {
    teardownFocus();
    return;
  }
  if (changed || !currentMain) {
    currentPath = "";
    update();
  }
}

function update() {
  scheduled = false;
  if (!focusEnabled) {
    teardownFocus();
    return;
  }
  try {
    const link = findProfileLink();
    const accountControl =
      link ||
      document.querySelector(
        '[data-testid="SideNav_AccountSwitcher_Button"]',
      ) ||
      document.querySelector('button[aria-label="Account menu" i]');
    if (accountNode !== accountControl) {
      accountObserver.disconnect();
      accountNode = accountControl;
      if (link) accountObserver.observe(link, { attributeFilter: ["href"] });
      else if (accountNode)
        accountObserver.observe(accountNode, {
          childList: true,
          characterData: true,
          subtree: true,
        });
    }
    syncAccount(link, accountNode);

    const route = WO.classifyRoute(location.pathname, account);
    const main =
      (route.home || route.native) &&
      document.querySelector('main[role="main"], main');
    const column = main && findPrimaryColumn(main);
    const composer = route.home && column && findComposer(column);
    const signedIn =
      account ||
      composer ||
      document.querySelector(
        '[data-testid="AppTabBar_Home_Link"], [data-testid="SideNav_NewTweet_Button"], [data-testid="FloatingActionButtons_Tweet_Button"], button[aria-label="Account menu" i], a[aria-label="Profile" i], header a[href="/home"]',
      );
    const activeMain = column && signedIn ? main : null;

    // Only trigger transition when moving between distinct real routes (ignore / -> /home redirect).
    const isSameHomeRedirect =
      (currentPath === "/" && route.path === "/home") ||
      (currentPath === "/home" && route.path === "/");
    if (
      currentPath &&
      currentPath !== route.path &&
      !isSameHomeRedirect &&
      (route.home || route.native)
    ) {
      startTransition();
    }
    if (
      currentPath &&
      currentPath !== route.path &&
      !route.home &&
      !route.native
    ) {
      finishTransition();
    }
    if (root.classList.contains("wo-loading")) {
      const content = route.home
        ? composer || (document.readyState === "complete" && activeMain)
        : column &&
          column.querySelector(
            'article, [data-testid="emptyState"], [data-testid="UserName"]',
          );
      const ready = content && content !== previousArticle;
      if (
        ready ||
        activeMain ||
        (column && !route.native && !route.home) ||
        document.querySelector(
          '[role="dialog"], [data-testid="error-detail"], [data-testid="loginButton"]',
        )
      ) {
        finishTransition();
      }
    }

    editorNode = composer && findEditor(composer);
    postButton = composer && findPostButton(composer);
    if (
      composer &&
      composer.dataset.writeOnly === "form" &&
      postButton &&
      (postButton.previousElementSibling !== saveDraft ||
        composer.nextElementSibling !== studioBar)
    ) {
      attachDraftButton(composer);
    }

    if (
      (!activeMain || host.isConnected) &&
      currentPath === route.path &&
      currentColumn === column &&
      activeMain === currentMain &&
      composer === currentComposer &&
      marked.every((element) => element.isConnected)
    ) {
      if (typeof syncPortfolioView === "function") syncPortfolioView(route, activeMain, column);
      return;
    }

    for (const element of marked) element.removeAttribute("data-write-only");
    marked = [];
    for (const node of document.querySelectorAll("[data-wo-chrome], [data-wo-rec], [data-wo-excluded-cell]")) {
      node.removeAttribute("data-wo-chrome");
      node.removeAttribute("data-wo-rec");
      node.removeAttribute("data-wo-excluded-cell");
    }
    fallback.remove();
    detachComposerUI();
    if (currentMain) currentMain.style.removeProperty("--write-only-scene");
    currentPath = route.path;
    currentColumn = column;
    currentMain = activeMain;
    currentComposer = composer;
    const isAnyProfile = Boolean(route.profile || route.anyProfile);
    root.classList.toggle("write-only-home", Boolean(activeMain));
    root.classList.toggle("wo-native", Boolean(activeMain && (route.native || isAnyProfile)));
    root.classList.toggle(
      "wo-profile",
      Boolean(activeMain && route.profilePosts),
    );
    root.classList.toggle("wo-profile-reader", Boolean(activeMain && isAnyProfile));
    watchSurfaces(activeMain && (route.native || isAnyProfile) ? column : null);
    // Watch any profile page so Who to follow / suggested accounts are always hidden cleanly.
    watchProfile(activeMain && (route.profilePosts || isAnyProfile) ? column : null);

    if (
      !activeMain &&
      account &&
      host.isConnected &&
      root.classList.contains("wo-thread-loading")
    )
      return;
    showPanel(activeMain);
    if (typeof syncReaderOnRoute === "function") syncReaderOnRoute();
    if (typeof syncPortfolioView === "function") syncPortfolioView(route, activeMain, column);
    if (!activeMain) return;
    markChromeSiblings(activeMain);

    if (route.native || isAnyProfile) {
      for (
        let node = column.parentElement;
        node && node !== main;
        node = node.parentElement
      ) {
        node.dataset.writeOnly = "layout";
        marked.push(node);
      }
      return;
    }

    if (!composer) {
      main.append(fallback);
      return;
    }

    composer.dataset.writeOnly = "form";
    marked.push(composer);
    attachDraftButton(composer);
    for (
      let node = composer.parentElement;
      node !== main;
      node = node.parentElement
    ) {
      node.dataset.writeOnly = "path";
      marked.push(node);
    }
  } catch (err) {
    finishTransition();
    console.error("[X Writing Studio]", err);
  }
}

// Runtime messages from background service worker & toolbar.
chrome.runtime.onMessage.addListener((message) => {
  if (message === "toggle-focus") {
    requestToggleFocus(!focusEnabled);
    return;
  }
  if (!message || typeof message !== "object") return;
  if (message.action === "focus-changed") {
    setFocusMode(message.enabled);
  } else if (message.action === "open-writer") {
    if (!focusEnabled) setFocusMode(true);
    expanded = true;
    layout();
    const target = editor();
    if (target) target.focus();
  }
});

// Mark reply wrappers & opaque native headers so X backgrounds don't show black bars.
function markReply(control) {
  if (!currentColumn || control.closest('article, [role="dialog"]')) return;
  let field = control.parentElement;
  while (field && field !== currentColumn) {
    if (field.matches('[data-testid="cellInnerDiv"], section, article')) return;
    if (field.querySelector('[data-testid="tweetButtonInline"]')) {
      if (field.querySelector("article")) return;
      field.setAttribute("data-wo-reply", "");
      for (
        let box = field.parentElement;
        box && box !== currentColumn;
        box = box.parentElement
      ) {
        if (
          box.matches('section, [data-testid="cellInnerDiv"]') ||
          box.querySelector('article, [data-testid^="UserAvatar"], a[href]')
        )
          break;
        box.setAttribute("data-wo-reply-wrap", "");
      }
      return;
    }
    field = field.parentElement;
  }
}

const surfaceSelector =
  '[data-testid="app-bar-back"], h2, [data-testid="tweetTextarea_0"], [data-testid="tweetButtonInline"], [contenteditable="true"], [role="progressbar"]';
function markSurfaces(container) {
  if (!currentColumn || !container) return;
  const controls = container.matches(surfaceSelector)
    ? [container]
    : container.querySelectorAll(surfaceSelector);
  for (const control of controls) {
    if (control.matches('[data-testid="tweetTextarea_0"]')) markReply(control);
    if (
      control.matches('[data-testid="tweetButtonInline"]') &&
      !control.closest("[data-wo-reply]")
    ) {
      const ed = currentColumn?.querySelector(
        '[data-testid="tweetTextarea_0"]',
      );
      if (ed) markReply(ed);
    }
    for (
      let node = control.parentElement;
      node && node !== currentColumn;
      node = node.parentElement
    ) {
      if (node.matches("article, button, [role=button], [data-wo-surface]"))
        break;
      node.setAttribute("data-wo-surface", "");
    }
  }
}

const surfaceObserver = new MutationObserver((records) => {
  if (!focusEnabled || !currentColumn) return;
  for (const record of records) {
    if (
      !record.addedNodes.length ||
      record.target.closest?.("article, [contenteditable=true]")
    )
      continue;
    for (const node of record.addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE || !node.isConnected) continue;
      if (!node.matches('article, [data-testid="tweetText"], svg, img'))
        markSurfaces(node);
    }
  }
});

function watchSurfaces(column) {
  surfaceObserver.disconnect();
  if (!column || !focusEnabled) return;
  markSurfaces(column);
  surfaceObserver.observe(column, { childList: true, subtree: true });
}

function scheduleUpdate() {
  if (scheduled || !focusEnabled || !focusInitialized) return;
  scheduled = true;
  requestAnimationFrame(update);
}

function onPageChange() {
  if (!focusEnabled || !focusInitialized || scheduled) return;
  const route = WO.classifyRoute(currentPath || location.pathname, account);
  if (
    !currentMain &&
    account &&
    !route.maybeSkinned &&
    !route.compose &&
    !route.profile &&
    !route.thread
  )
    return;
  if (
    !currentMain ||
    !currentColumn?.isConnected ||
    !host.isConnected ||
    !accountNode?.isConnected
  ) {
    scheduleUpdate();
    return;
  }
  if (root.classList.contains("wo-native")) return;
  if (
    !editorNode?.isConnected ||
    !postButton?.isConnected ||
    !saveDraft.isConnected
  ) {
    scheduleUpdate();
  }
}

const pageObserver = new MutationObserver(onPageChange);
pageObserver.observe(root, { childList: true, subtree: true });
const accountObserver = new MutationObserver(scheduleUpdate);

function checkRoute() {
  if (!focusEnabled || !focusInitialized) return;
  if (currentPath === WO.normalizePath(location.pathname)) return;
  scheduleUpdate();
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted) finishTransition();
});

window.navigation?.addEventListener("navigate", (event) => {
  if (!focusEnabled) return;
  try {
    const next = WO.normalizePath(new URL(event.destination.url).pathname);
    previousArticle = null;
    if (
      next !== WO.normalizePath(location.pathname) &&
      /\/status\/\d+$/.test(next) &&
      currentColumn
    ) {
      const article = currentColumn.querySelector("article");
      const permalink = article?.querySelector("time")?.closest("a");
      if (permalink && WO.normalizePath(permalink.pathname) !== next)
        previousArticle = article;
    }
  } catch {
    previousArticle = null;
  }
});
window.addEventListener("popstate", checkRoute);
window.navigation?.addEventListener("currententrychange", checkRoute);

// Read persisted focusEnabled BEFORE showing any curtain so normal X never flashes
// and users are never trapped behind a dark image on slow/logged-out loads.
store
  .get("focusEnabled")
  .then((data) => {
    focusEnabled =
      typeof data.focusEnabled === "boolean" ? data.focusEnabled : true;
    focusInitialized = true;
    if (typeof setFocusSwitchUI === "function") setFocusSwitchUI(focusEnabled);
    if (focusEnabled) {
      if (
        WO.classifyRoute(location.pathname, "").maybeSkinned &&
        !document.querySelector('main[role="main"], main')
      ) {
        startTransition();
      }
      update();
    } else {
      teardownFocus();
    }
  })
  .catch(() => {
    focusEnabled = true;
    focusInitialized = true;
    update();
  });

// Always clear the loading curtain once the document finishes loading.
window.addEventListener("load", () => {
  if (!currentMain || !root.classList.contains("wo-thread-loading")) {
    finishTransition();
  }
});
