// Background service worker: single source of truth for focus state & toolbar UI.
const FOCUS_KEY = "focusEnabled";

const ICONS_ON = {
  16: "/icons/icon-16.png",
  32: "/icons/icon-32.png"
};
const ICONS_OFF = {
  16: "/icons/icon-16-disabled.png",
  32: "/icons/icon-32-disabled.png"
};

async function getFocusEnabled() {
  try {
    const data = await chrome.storage.local.get(FOCUS_KEY);
    return typeof data[FOCUS_KEY] === "boolean" ? data[FOCUS_KEY] : true;
  } catch {
    return true;
  }
}

async function applyToolbarState(enabled) {
  try {
    await chrome.action.setIcon({ path: enabled ? ICONS_ON : ICONS_OFF });
    await chrome.action.setTitle({
      title: enabled
        ? "X Writing Studio: Focus mode ON (click to show normal X)"
        : "X Writing Studio: Focus mode OFF (click to hide distractions)"
    });
    await chrome.action.setBadgeText({ text: enabled ? "" : "OFF" });
    if (!enabled) {
      await chrome.action.setBadgeBackgroundColor({ color: "#57534e" });
    }
  } catch {
    // Ignore transient action errors during browser startup/shutdown.
  }
}

async function setFocusEnabled(next) {
  const enabled = Boolean(next);
  await chrome.storage.local.set({ [FOCUS_KEY]: enabled });
  await applyToolbarState(enabled);
  return enabled;
}

async function toggleFocus(tabId) {
  const current = await getFocusEnabled();
  const next = await setFocusEnabled(!current);
  if (typeof tabId === "number") {
    try {
      await chrome.tabs.sendMessage(tabId, { action: "focus-changed", enabled: next });
    } catch {
      // Tab may be outside X or need a refresh; storage listener handles open X tabs.
    }
  }
  return next;
}

chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.local.get(FOCUS_KEY);
  const enabled = typeof data[FOCUS_KEY] === "boolean" ? data[FOCUS_KEY] : true;
  if (typeof data[FOCUS_KEY] !== "boolean") {
    await chrome.storage.local.set({ [FOCUS_KEY]: enabled });
  }
  await applyToolbarState(enabled);
});

chrome.runtime.onStartup.addListener(async () => {
  await applyToolbarState(await getFocusEnabled());
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[FOCUS_KEY]) {
    const val = typeof changes[FOCUS_KEY].newValue === "boolean" ? changes[FOCUS_KEY].newValue : true;
    applyToolbarState(val);
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  await toggleFocus(tab?.id);
});

chrome.commands?.onCommand.addListener(async (command) => {
  if (command === "toggle-focus") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
    await toggleFocus(tab?.id);
  } else if (command === "open-writer") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
    if (!tab?.id) return;
    const enabled = await getFocusEnabled();
    if (!enabled) await setFocusEnabled(true);
    try {
      await chrome.tabs.sendMessage(tab.id, { action: "open-writer" });
    } catch {
      // Non-X tabs have no content script.
    }
  }
});

// Only the selected ID crosses a page load, never a draft's contents.
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!message || typeof message !== "object") return false;
  if (message.action === "setFocus") {
    setFocusEnabled(message.enabled)
      .then(enabled => respond({ ok: true, enabled }))
      .catch(() => respond({ ok: false }));
    return true;
  }
  if (message.action === "getFocus") {
    getFocusEnabled()
      .then(enabled => respond({ ok: true, enabled }))
      .catch(() => respond({ ok: true, enabled: true }));
    return true;
  }
  const tabId = sender?.tab?.id;
  if (typeof tabId !== "number") {
    respond(null);
    return false;
  }
  const key = "draft:" + tabId;
  if (message.action === "queueDraft") {
    if (!message.account || !message.id) {
      respond(false);
      return false;
    }
    chrome.storage.session
      .set({ [key]: { account: String(message.account), id: String(message.id) } })
      .then(() => respond(true))
      .catch(() => respond(false));
    return true;
  }
  if (message.action === "takeDraft") {
    chrome.storage.session
      .get(key)
      .then(data => {
        if (data[key]) chrome.storage.session.remove(key).catch(() => {});
        respond(data[key] || null);
      })
      .catch(() => respond(null));
    return true;
  }
  return false;
});
