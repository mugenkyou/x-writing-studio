// X owns the editor and Post button. These siblings only handle local drafting,
// live character/word feedback, and autosave without replacing X's native controls.
const saveDraft = document.createElement("button");
saveDraft.type = "button";
saveDraft.id = "wo-save";
saveDraft.title = "Save text to local drafts (Ctrl/Cmd+Shift+S)";
saveDraft.setAttribute("aria-label", "Save draft");
saveDraft.innerHTML = icon("save") + "<span>Save draft</span>";

const studioBar = document.createElement("div");
studioBar.id = "wo-studio-bar";
studioBar.setAttribute("role", "status");
studioBar.setAttribute("aria-live", "polite");

const barLeft = document.createElement("div");
barLeft.className = "wo-bar-group";
const statusWrap = document.createElement("span");
statusWrap.className = "wo-status";
const statusDot = document.createElement("span");
statusDot.className = "wo-dot";
const statusLabel = document.createElement("span");
statusLabel.textContent = "Ready";
statusWrap.append(statusDot, statusLabel);
barLeft.append(statusWrap);

const barRight = document.createElement("div");
barRight.className = "wo-bar-group";
const charMeter = document.createElement("span");
charMeter.className = "wo-meter";
const charMeterFill = document.createElement("span");
charMeterFill.className = "wo-meter-fill";
charMeter.append(charMeterFill);
const charCountEl = document.createElement("span");
charCountEl.className = "wo-count";
charCountEl.textContent = "0 / 280";
const sepEl = document.createElement("span");
sepEl.className = "wo-sep";
sepEl.textContent = "·";
const wordCountEl = document.createElement("span");
wordCountEl.className = "wo-count";
wordCountEl.textContent = "0 words";

const barDraftsBtn = document.createElement("button");
barDraftsBtn.type = "button";
barDraftsBtn.className = "wo-mini-btn";
barDraftsBtn.textContent = "Drafts";
barDraftsBtn.addEventListener("click", () => openStudio("drafts"));

const barThreadsBtn = document.createElement("button");
barThreadsBtn.type = "button";
barThreadsBtn.className = "wo-mini-btn";
barThreadsBtn.textContent = "Threads";
barThreadsBtn.addEventListener("click", () => openStudio("threads"));

const barWallpaperBtn = document.createElement("button");
barWallpaperBtn.type = "button";
barWallpaperBtn.className = "wo-mini-btn wo-icon-btn";
barWallpaperBtn.title = "Change wallpaper";
barWallpaperBtn.setAttribute("aria-label", "Change wallpaper");
barWallpaperBtn.innerHTML = icon("picture");
barWallpaperBtn.addEventListener("click", () => openWallpaperGallery());

barRight.append(charMeter, charCountEl, sepEl, wordCountEl, barDraftsBtn, barThreadsBtn, barWallpaperBtn);
studioBar.append(barLeft, barRight);

let autosaveTimer = null;
let lastSavedText = "";
let lastSavedAt = 0;

function setDraftStatus(state, message) {
  statusDot.dataset.state = state;
  statusLabel.textContent = message;
}

function updateComposerMetrics() {
  const target = editor();
  const text = readEditorText(target);
  const limit = WO.getCharLimit(preferences);
  const chars = WO.countWeightedChars(text);
  const remaining = limit - chars;
  const words = WO.countWords(text);
  const urls = WO.countUrls(text);
  const pct = Math.min(100, Math.round((chars / limit) * 100));
  const level = chars > limit ? "over" : remaining <= Math.min(20, Math.round(limit * 0.1)) && chars > 0 ? "warn" : "ok";

  charCountEl.dataset.level = level;
  charMeterFill.dataset.level = level;
  charMeterFill.style.width = pct + "%";
  const urlNote = urls > 0 ? ` (${urls} link${urls > 1 ? "s" : ""})` : "";
  charCountEl.textContent = chars > limit
    ? `${chars} / ${limit} · ${Math.abs(remaining)} over${urlNote}`
    : `${chars} / ${limit} · ${remaining} left${urlNote}`;
  wordCountEl.textContent = `${words} word${words === 1 ? "" : "s"}`;

  if (!text.trim()) {
    setDraftStatus("idle", lastSavedAt ? `Saved ${WO.formatClock(lastSavedAt)}` : "Ready · Local only");
  }
}

function draftRow(row, link) {
  const group = document.createElement("div");
  group.className = "draft-row";
  group.classList.toggle("active", editing === row.id);

  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "action";
  copy.title = "Copy draft";
  copy.setAttribute("aria-label", "Copy draft");
  copy.innerHTML = icon("copy");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(row.text);
      notice("Draft copied");
    } catch {
      notice("Couldn’t copy. Open the draft to select its text.");
    }
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "action";
  remove.title = "Delete draft";
  remove.setAttribute("aria-label", "Delete draft");
  remove.innerHTML = icon("close");

  let resetTimer = null;
  const resetConfirm = () => {
    clearTimeout(resetTimer);
    resetTimer = null;
    remove.classList.remove("confirm-danger");
    remove.title = "Delete draft";
    remove.setAttribute("aria-label", "Delete draft");
    remove.innerHTML = icon("close");
  };

  remove.addEventListener("blur", () => {
    if (remove.classList.contains("confirm-danger")) resetConfirm();
  });

  remove.addEventListener("click", async () => {
    if (!remove.classList.contains("confirm-danger")) {
      remove.classList.add("confirm-danger");
      remove.title = "Click again to permanently delete";
      remove.textContent = "Delete?";
      resetTimer = setTimeout(resetConfirm, 4000);
      return;
    }
    clearTimeout(resetTimer);
    if (editing === row.id) editing = null;
    await store.remove(keyFor(row));
  });

  group.append(link, copy, remove);
  return group;
}

async function saveText(text, options = {}) {
  if (!loaded || !account) {
    if (!options.silent) notice("Waiting for your X profile.");
    return false;
  }
  const existing = editing ? items[account + ":drafts:" + editing] : null;
  const row = WO.createDraftRecord(text, {
    id: editing || undefined,
    createdAt: existing?.createdAt,
    title: existing?.title
  });
  setDraftStatus("saving", "Saving…");
  try {
    await store.set({ [keyFor(row)]: row });
    items[keyFor(row)] = row;
    editing = row.id;
    lastSavedText = WO.normalizeTextForCompare(text);
    lastSavedAt = row.updatedAt;
    setDraftStatus("saved", `Saved ${WO.formatClock(row.updatedAt)}`);
    libraryChanged = true;
    scheduleLibrary();
    return true;
  } catch {
    setDraftStatus("error", "Save failed");
    if (!options.silent) notice("Couldn’t save. Your text is still in the composer.");
    return false;
  }
}

async function manualSaveComposer() {
  const text = readEditorText(editor());
  if (!text?.trim()) return notice("Write something first.");
  if (await saveText(text)) {
    notice("Draft saved · Text only");
  }
}

saveDraft.addEventListener("click", async event => {
  event.preventDefault();
  event.stopPropagation();
  await manualSaveComposer();
});

function detachComposerUI() {
  clearTimeout(autosaveTimer);
  autosaveTimer = null;
  saveDraft.remove();
  studioBar.remove();
}

function attachDraftButton(form) {
  if (!focusEnabled) {
    detachComposerUI();
    return;
  }
  const post = findPostButton(form);
  if (!post) {
    detachComposerUI();
    return;
  }
  if (post.previousElementSibling !== saveDraft) post.before(saveDraft);
  if (form.nextElementSibling !== studioBar) form.after(studioBar);
  const target = editor();
  if (!target) return;
  if (!readEditorText(target).trim()) {
    editing = null;
    lastSavedText = "";
  }
  updateComposerMetrics();
  if (queuedDraft && loaded && account === queuedDraft.account) {
    const row = items[account + ":drafts:" + queuedDraft.id];
    queuedDraft = null;
    if (row) openDraft(row);
  }
}

// A draft selected on a thread follows this tab back to Home.
let queuedDraft = null;
chrome.runtime.sendMessage({ action: "takeDraft" })
  .then(pending => {
    if (!pending) return;
    queuedDraft = pending;
    attachDraftButton(document.querySelector('[data-write-only="form"]'));
  })
  .catch(() => {});

async function openDraft(row) {
  const target = editor();
  if (!target) {
    if (row && !get("#write").hidden) {
      try {
        await chrome.runtime.sendMessage({ action: "queueDraft", account, id: row.id });
      } catch {}
      get("#write").click();
    } else {
      notice("Waiting for the X composer.");
    }
    return;
  }
  if (!wide.matches) { expanded = false; layout(); }
  if (row && row.id === editing) return target.focus();

  // Preserve current text before switching. Never clear attachments or polls.
  const form = target.closest('[data-write-only="form"]');
  if (form && form.querySelector('[data-testid="attachments"], [data-testid="pollForm"]')) {
    return notice("Finish or remove the attachment before switching drafts.");
  }
  const current = readEditorText(target);
  if (current.trim() && !(await saveText(current))) return;
  target.focus();
  if (target.tagName === "TEXTAREA") {
    clearTimeout(autosaveTimer);
    editing = null;
    if (!row) {
      writeEditorText(target, "");
      lastSavedText = "";
      updateComposerMetrics();
      return renderLibrary();
    }
    const textToInsert = row.text || "";
    writeEditorText(target, textToInsert);
    editing = row.id;
    lastSavedText = WO.normalizeTextForCompare(textToInsert);
    lastSavedAt = row.updatedAt || row.date || Date.now();
    setDraftStatus("saved", `Loaded · ${WO.formatRelativeTime(lastSavedAt)}`);
    updateComposerMetrics();
    renderLibrary();
    return;
  }
  if (current.trim()) {
    try {
      const selection = window.getSelection();
      selection?.selectAllChildren(target);
      document.execCommand("delete");
    } catch {
      return notice("Clear the composer manually to switch drafts.");
    }
    if (readEditorText(target).trim()) return notice("Clear the composer to switch drafts.");
  }
  clearTimeout(autosaveTimer);
  editing = null;
  if (!row) {
    lastSavedText = "";
    updateComposerMetrics();
    return renderLibrary();
  }
  const textToInsert = row.text || "";
  let inserted = false;
  try {
    const data = new DataTransfer();
    data.setData("text/plain", textToInsert);
    const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data });
    target.dispatchEvent(paste);
    inserted = Boolean(readEditorText(target).trim());
  } catch {}
  if (!inserted) {
    try {
      document.execCommand("insertText", false, textToInsert);
    } catch {
      notice("Couldn’t paste automatically. Use Copy next to the draft.");
      return;
    }
  }
  editing = row.id;
  lastSavedText = WO.normalizeTextForCompare(textToInsert);
  lastSavedAt = row.updatedAt || row.date || Date.now();
  setDraftStatus("saved", `Loaded · ${WO.formatRelativeTime(lastSavedAt)}`);
  updateComposerMetrics();
  renderLibrary();
  setTimeout(() => {
    if (editing === row.id && !readEditorText(target).trim() && textToInsert.trim()) {
      editing = null;
      notice("Use the copy icon beside the draft and paste it into X.");
    }
  }, 350);
}

get("#new").addEventListener("click", () => openDraft(null));

// Live counters, debounced autosave, and clearing draft link on empty composer.
document.addEventListener("input", event => {
  if (!focusEnabled) return;
  const target = event.target;
  const isEditable = target?.isContentEditable || target?.tagName === "TEXTAREA";
  if (!isEditable || !target.closest?.('[data-write-only="form"]')) return;
  updateComposerMetrics();
  const text = readEditorText(target);
  if (!text.trim()) {
    clearTimeout(autosaveTimer);
    editing = null;
    lastSavedText = "";
    return;
  }
  const norm = WO.normalizeTextForCompare(text);
  if (norm === lastSavedText) return;
  setDraftStatus("unsaved", "Unsaved changes");
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    if (!focusEnabled || !loaded) return;
    const latest = readEditorText(editor());
    if (!latest.trim() || WO.normalizeTextForCompare(latest) === lastSavedText) return;
    saveText(latest, { silent: true });
  }, 1200);
});
