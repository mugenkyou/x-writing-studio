// Writer Studio: Draft Manager, Thread Studio, Dashboard, Focus Timer,
// Preferences, Backup & Export, and Keyboard Shortcuts.
let studioTab = "drafts";
let selectedDraftId = null;
let selectedThreadId = null;
let studioSearchQuery = "";
let studioDirty = false;
let confirmDeleteId = null;
let confirmDeleteTimer = null;

// Focus session timer state (local, zero notification spam)
let timerRemaining = 25 * 60;
let timerRunning = false;
let timerInterval = null;

function setConfirmDelete(id, onReset) {
  clearTimeout(confirmDeleteTimer);
  confirmDeleteId = id;
  confirmDeleteTimer = setTimeout(() => {
    if (confirmDeleteId === id) {
      confirmDeleteId = null;
      if (onReset) onReset();
    }
  }, 4000);
}

function getAllDrafts() {
  return Object.values(items)
    .filter(row => row && row.type === "drafts")
    .map(WO.normalizeDraft)
    .filter(Boolean)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function getAllThreadDrafts() {
  return Object.values(items)
    .filter(row => row && row.type === "threadDrafts")
    .map(WO.normalizeThread)
    .filter(Boolean)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function getAllPosts() {
  return Object.values(items)
    .filter(row => WO.isVerifiedMyPost(row, account))
    .sort(WO.comparePostsNewestFirst);
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "on") {
      for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
    } else if (v !== undefined && v !== null && v !== false) {
      node.setAttribute(k, v === true ? "" : String(v));
    }
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child !== null && child !== undefined && child !== false) node.append(child);
  }
  return node;
}

function openStudio(tab = "drafts", itemId = null) {
  studioTab = tab;
  if (tab === "drafts" && itemId) selectedDraftId = itemId;
  if (tab === "threads" && itemId) selectedThreadId = itemId;
  studioDirty = false;
  confirmDeleteId = null;
  const dlg = get("#studio-dialog");
  if (!dlg.open) dlg.showModal();
  renderStudio();
}

function refreshStudioIfOpen() {
  const dlg = get("#studio-dialog");
  if (!dlg.open || studioDirty) return;
  if (studioTab === "drafts" || studioTab === "threads" || studioTab === "dashboard") {
    renderStudio();
  }
}

function renderStudio() {
  const titles = {
    drafts: "Draft Manager",
    threads: "Thread Studio",
    dashboard: "Writing Dashboard",
    timer: "Focus Timer",
    prefs: "Preferences",
    backup: "Backup & Export",
    shortcuts: "Keyboard Shortcuts"
  };
  get("#studio-title").textContent = titles[studioTab] || "Writer Studio";
  for (const tabBtn of panel.querySelectorAll(".dlg-tabs button")) {
    tabBtn.setAttribute("aria-selected", String(tabBtn.dataset.tab === studioTab));
  }
  const body = get("#studio-body");
  body.replaceChildren();
  if (studioTab === "drafts") renderDraftManager(body);
  else if (studioTab === "threads") renderThreadStudio(body);
  else if (studioTab === "dashboard") renderDashboard(body);
  else if (studioTab === "timer") renderTimer(body);
  else if (studioTab === "prefs") renderPreferences(body);
  else if (studioTab === "backup") renderBackup(body);
  else if (studioTab === "shortcuts") renderShortcuts(body);
}

for (const tabBtn of panel.querySelectorAll(".dlg-tabs button")) {
  tabBtn.addEventListener("click", () => {
    studioTab = tabBtn.dataset.tab;
    studioDirty = false;
    confirmDeleteId = null;
    renderStudio();
  });
}

get("#studio-close").addEventListener("click", () => get("#studio-dialog").close());
get("#open-drafts").addEventListener("click", () => openStudio("drafts"));
get("#footer-drafts").addEventListener("click", () => openStudio("drafts"));
get("#open-threads").addEventListener("click", () => openStudio("threads"));
get("#open-dashboard").addEventListener("click", () => openStudio("dashboard"));
get("#open-timer").addEventListener("click", () => openStudio("timer"));
get("#open-prefs").addEventListener("click", () => openStudio("prefs"));
get("#footer-prefs").addEventListener("click", () => openStudio("prefs"));
get("#open-backup").addEventListener("click", () => openStudio("backup"));
get("#open-shortcuts").addEventListener("click", () => openStudio("shortcuts"));
get("#timer-chip").addEventListener("click", () => openStudio("timer"));

// ---------- DRAFT MANAGER ----------
function renderDraftManager(body) {
  const all = getAllDrafts();
  const q = studioSearchQuery.trim().toLowerCase();
  const filtered = all.filter(d =>
    !q || d.title.toLowerCase().includes(q) || d.text.toLowerCase().includes(q)
  );
  if (!selectedDraftId && filtered.length) selectedDraftId = filtered[0].id;
  if (selectedDraftId && !all.some(d => d.id === selectedDraftId)) {
    selectedDraftId = filtered[0]?.id || null;
  }
  const active = all.find(d => d.id === selectedDraftId) || null;

  const searchEl = el("input", {
    class: "field-input",
    type: "search",
    placeholder: "Search drafts…",
    value: studioSearchQuery,
    "aria-label": "Search drafts",
    on: {
      input: e => {
        studioSearchQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderStudio();
        const nextInput = body.querySelector('input[type="search"]');
        if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(pos, pos); }
      }
    }
  });

  const newBtn = el("button", {
    type: "button",
    class: "btn btn-accent",
    text: "+ New draft",
    on: {
      click: async () => {
        if (!loaded) return notice("Waiting for your X profile.");
        const rec = WO.createDraftRecord("", { title: "Untitled draft" });
        await store.set({ [keyFor(rec)]: rec });
        items[keyFor(rec)] = rec;
        selectedDraftId = rec.id;
        studioDirty = false;
        libraryChanged = true;
        scheduleLibrary();
        renderStudio();
      }
    }
  });

  const listPane = el("div", { class: "pane-list" }, [
    el("div", { class: "row-actions" }, [newBtn]),
    searchEl
  ]);

  if (!filtered.length) {
    listPane.append(el("p", {
      class: "empty",
      text: q ? "No drafts match your search." : "No drafts saved yet. Click New draft to begin."
    }));
  } else {
    for (const d of filtered) {
      listPane.append(el("button", {
        type: "button",
        class: "list-item",
        "aria-selected": String(d.id === selectedDraftId),
        on: {
          click: () => {
            selectedDraftId = d.id;
            studioDirty = false;
            confirmDeleteId = null;
            renderStudio();
          }
        }
      }, [
        el("span", { class: "title ellipsis", text: d.title }),
        el("span", { class: "preview ellipsis", text: d.text.replace(/\s+/g, " ").trim() || "Empty draft" }),
        el("span", { class: "meta" }, [
          el("span", { text: WO.formatRelativeTime(d.updatedAt) }),
          el("span", { text: WO.countWords(d.text) + " words" })
        ])
      ]));
    }
  }

  const editorCol = el("div", { class: "editor-col" });
  if (!active) {
    editorCol.append(el("p", { class: "muted", text: "Select a draft or create a new one to edit it here." }));
  } else {
    const titleInput = el("input", {
      class: "field-input",
      type: "text",
      value: active.title,
      placeholder: "Draft title",
      "aria-label": "Draft title"
    });
    const textArea = el("textarea", {
      class: "field-textarea",
      placeholder: "Write your draft…",
      "aria-label": "Draft content"
    });
    textArea.value = active.text;

    const metrics = el("span", { class: "muted" });
    const updateMetrics = () => {
      const limit = WO.getCharLimit(preferences);
      const count = WO.countWeightedChars(textArea.value);
      const remaining = limit - count;
      const words = WO.countWords(textArea.value);
      metrics.textContent = `${count} / ${limit} chars (${remaining >= 0 ? remaining + " left" : Math.abs(remaining) + " over"}) · ${words} words`;
    };
    updateMetrics();

    titleInput.addEventListener("input", () => { studioDirty = true; });
    textArea.addEventListener("input", () => { studioDirty = true; updateMetrics(); });

    const saveBtn = el("button", {
      type: "button",
      class: "btn btn-accent",
      text: "Save changes",
      on: {
        click: async () => {
          const updated = WO.createDraftRecord(textArea.value, {
            id: active.id,
            createdAt: active.createdAt,
            title: titleInput.value.trim() || WO.deriveTitle(textArea.value)
          });
          await store.set({ [keyFor(updated)]: updated });
          items[keyFor(updated)] = updated;
          studioDirty = false;
          libraryChanged = true;
          scheduleLibrary();
          notice("Draft saved");
          renderStudio();
        }
      }
    });

    const restoreBtn = el("button", {
      type: "button",
      class: "btn",
      text: "Restore to X composer",
      on: {
        click: async () => {
          const updated = WO.createDraftRecord(textArea.value, {
            id: active.id,
            createdAt: active.createdAt,
            title: titleInput.value.trim() || WO.deriveTitle(textArea.value)
          });
          await store.set({ [keyFor(updated)]: updated });
          items[keyFor(updated)] = updated;
          studioDirty = false;
          get("#studio-dialog").close();
          await openDraft(updated);
        }
      }
    });

    const dupBtn = el("button", {
      type: "button",
      class: "btn",
      text: "Duplicate",
      on: {
        click: async () => {
          const copy = WO.createDraftRecord(textArea.value, {
            title: (titleInput.value.trim() || active.title) + " (copy)"
          });
          await store.set({ [keyFor(copy)]: copy });
          items[keyFor(copy)] = copy;
          selectedDraftId = copy.id;
          studioDirty = false;
          libraryChanged = true;
          scheduleLibrary();
          notice("Draft duplicated");
          renderStudio();
        }
      }
    });

    const copyBtn = el("button", {
      type: "button",
      class: "btn",
      text: "Copy",
      on: {
        click: async () => {
          try {
            await navigator.clipboard.writeText(textArea.value);
            notice("Draft copied");
          } catch {
            notice("Couldn’t copy. Select the text manually.");
          }
        }
      }
    });

    const expTxt = el("button", {
      type: "button",
      class: "btn",
      text: "Export TXT",
      on: {
        click: () => {
          const rec = WO.createDraftRecord(textArea.value, { id: active.id, createdAt: active.createdAt, title: titleInput.value });
          downloadFile(WO.safeFilename(rec.title, "txt"), WO.formatDraftTxt(rec), "text/plain;charset=utf-8");
        }
      }
    });

    const expMd = el("button", {
      type: "button",
      class: "btn",
      text: "Export MD",
      on: {
        click: () => {
          const rec = WO.createDraftRecord(textArea.value, { id: active.id, createdAt: active.createdAt, title: titleInput.value });
          downloadFile(WO.safeFilename(rec.title, "md"), WO.formatDraftMarkdown(rec), "text/markdown;charset=utf-8");
        }
      }
    });

    const delBtn = el("button", {
      type: "button",
      class: "btn btn-danger",
      text: confirmDeleteId === active.id ? "Confirm delete?" : "Delete",
      on: {
        click: async () => {
          if (confirmDeleteId !== active.id) {
            setConfirmDelete(active.id, () => {
              if (get("#studio-dialog").open && studioTab === "drafts") renderStudio();
            });
            delBtn.textContent = "Confirm delete?";
            return;
          }
          clearTimeout(confirmDeleteTimer);
          confirmDeleteId = null;
          if (editing === active.id) editing = null;
          await store.remove(keyFor(active));
          delete items[keyFor(active)];
          selectedDraftId = null;
          studioDirty = false;
          libraryChanged = true;
          scheduleLibrary();
          notice("Draft deleted");
          renderStudio();
        }
      }
    });

    editorCol.append(
      titleInput,
      textArea,
      el("div", { class: "row-actions" }, [metrics]),
      el("div", { class: "soft", text: `Created ${WO.formatShortDate(active.createdAt)} · Updated ${WO.formatRelativeTime(active.updatedAt)}` }),
      el("div", { class: "row-actions" }, [saveBtn, restoreBtn, dupBtn, copyBtn, expTxt, expMd, delBtn])
    );
  }

  body.append(el("div", { class: "split" }, [listPane, editorCol]));
}

// ---------- THREAD STUDIO ----------
function renderThreadStudio(body) {
  const all = getAllThreadDrafts();
  const q = studioSearchQuery.trim().toLowerCase();
  const filtered = all.filter(t =>
    !q || t.title.toLowerCase().includes(q) || t.posts.some(p => (p.text || "").toLowerCase().includes(q))
  );
  if (!selectedThreadId && filtered.length) selectedThreadId = filtered[0].id;
  if (selectedThreadId && !all.some(t => t.id === selectedThreadId)) {
    selectedThreadId = filtered[0]?.id || null;
  }
  const active = all.find(t => t.id === selectedThreadId) || null;

  const newBtn = el("button", {
    type: "button",
    class: "btn btn-accent",
    text: "+ New thread",
    on: {
      click: async () => {
        if (!loaded) return notice("Waiting for your X profile.");
        const rec = WO.createThreadRecord({ title: "Untitled thread" });
        await store.set({ [keyFor(rec)]: rec });
        items[keyFor(rec)] = rec;
        selectedThreadId = rec.id;
        studioDirty = false;
        libraryChanged = true;
        scheduleLibrary();
        renderStudio();
      }
    }
  });

  const searchEl = el("input", {
    class: "field-input",
    type: "search",
    placeholder: "Search threads…",
    value: studioSearchQuery,
    "aria-label": "Search thread drafts",
    on: {
      input: e => {
        studioSearchQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderStudio();
        const nextInput = body.querySelector('input[type="search"]');
        if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(pos, pos); }
      }
    }
  });

  const listPane = el("div", { class: "pane-list" }, [
    el("div", { class: "row-actions" }, [newBtn]),
    searchEl
  ]);

  if (!filtered.length) {
    listPane.append(el("p", { class: "empty", text: q ? "No threads match." : "Create a multi-post thread draft to plan before posting." }));
  } else {
    for (const t of filtered) {
      listPane.append(el("button", {
        type: "button",
        class: "list-item",
        "aria-selected": String(t.id === selectedThreadId),
        on: {
          click: () => {
            selectedThreadId = t.id;
            studioDirty = false;
            confirmDeleteId = null;
            renderStudio();
          }
        }
      }, [
        el("span", { class: "title ellipsis", text: t.title }),
        el("span", { class: "meta" }, [
          el("span", { text: `${t.posts.length} posts` }),
          el("span", { text: WO.formatRelativeTime(t.updatedAt) })
        ])
      ]));
    }
  }

  const editorCol = el("div", { class: "editor-col" });
  if (!active) {
    editorCol.append(el("p", { class: "muted", text: "Select or create a thread draft. Each post can be copied or restored individually into X’s composer." }));
  } else {
    let workingPosts = active.posts.map(p => ({ ...p }));
    let workingTitle = active.title;

    const persistThread = async (notifyMsg) => {
      const updated = WO.createThreadRecord({
        id: active.id,
        createdAt: active.createdAt,
        title: workingTitle.trim() || WO.deriveTitle(workingPosts[0]?.text, "Untitled thread"),
        posts: workingPosts
      });
      await store.set({ [keyFor(updated)]: updated });
      items[keyFor(updated)] = updated;
      studioDirty = false;
      libraryChanged = true;
      scheduleLibrary();
      if (notifyMsg) notice(notifyMsg);
      return updated;
    };

    const titleInput = el("input", {
      class: "field-input",
      type: "text",
      value: workingTitle,
      placeholder: "Thread title",
      "aria-label": "Thread title",
      on: { input: e => { workingTitle = e.target.value; studioDirty = true; } }
    });
    editorCol.append(titleInput);

    const limit = WO.getCharLimit(preferences);
    const postsContainer = el("div", { class: "editor-col" });

    const renderBlocks = () => {
      postsContainer.replaceChildren();
      workingPosts.forEach((post, idx) => {
        const counter = el("span", { class: "badge" });
        const updateCounter = () => {
          const c = WO.countWeightedChars(post.text);
          counter.textContent = `${c}/${limit}`;
          counter.className = "badge " + (c > limit ? "danger" : c >= limit - 20 ? "warn" : "");
        };
        updateCounter();

        const ta = el("textarea", {
          class: "field-textarea",
          placeholder: `Post ${idx + 1} of ${workingPosts.length}…`,
          "aria-label": `Thread post ${idx + 1}`
        });
        ta.value = post.text;
        ta.addEventListener("input", e => {
          post.text = e.target.value;
          studioDirty = true;
          updateCounter();
        });

        const upBtn = el("button", {
          type: "button", class: "btn", text: "↑", title: "Move up", disabled: idx === 0,
          on: { click: () => { [workingPosts[idx - 1], workingPosts[idx]] = [workingPosts[idx], workingPosts[idx - 1]]; studioDirty = true; renderBlocks(); } }
        });
        const downBtn = el("button", {
          type: "button", class: "btn", text: "↓", title: "Move down", disabled: idx === workingPosts.length - 1,
          on: { click: () => { [workingPosts[idx + 1], workingPosts[idx]] = [workingPosts[idx], workingPosts[idx + 1]]; studioDirty = true; renderBlocks(); } }
        });
        const copyBtn = el("button", {
          type: "button", class: "btn", text: "Copy",
          on: { click: async () => { try { await navigator.clipboard.writeText(post.text); notice(`Copied post ${idx + 1}`); } catch { notice("Couldn’t copy."); } } }
        });
        const sendBtn = el("button", {
          type: "button", class: "btn", text: "To composer",
          on: {
            click: async () => {
              await persistThread();
              const tempDraft = WO.createDraftRecord(post.text, { title: `${workingTitle || "Thread"} (${idx + 1}/${workingPosts.length})` });
              get("#studio-dialog").close();
              await openDraft(tempDraft);
            }
          }
        });
        const rmBtn = el("button", {
          type: "button", class: "btn btn-danger", text: "Remove", disabled: workingPosts.length <= 1,
          on: { click: () => { workingPosts.splice(idx, 1); studioDirty = true; renderBlocks(); } }
        });

        postsContainer.append(el("div", { class: "thread-post" }, [
          el("header", {}, [
            el("strong", { text: `Post ${idx + 1}/${workingPosts.length}` }),
            el("div", { class: "row-actions" }, [counter, upBtn, downBtn, copyBtn, sendBtn, rmBtn])
          ]),
          ta
        ]));
      });
    };
    renderBlocks();

    const addPostBtn = el("button", {
      type: "button", class: "btn", text: "+ Add post",
      on: {
        click: () => {
          workingPosts.push({ id: "p-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6), text: "" });
          studioDirty = true;
          renderBlocks();
        }
      }
    });
    const saveBtn = el("button", {
      type: "button", class: "btn btn-accent", text: "Save thread",
      on: { click: async () => { await persistThread("Thread saved"); renderStudio(); } }
    });
    const dupBtn = el("button", {
      type: "button", class: "btn", text: "Duplicate",
      on: {
        click: async () => {
          const copy = WO.createThreadRecord({
            title: (workingTitle || active.title) + " (copy)",
            posts: workingPosts.map(p => ({ text: p.text }))
          });
          await store.set({ [keyFor(copy)]: copy });
          items[keyFor(copy)] = copy;
          selectedThreadId = copy.id;
          studioDirty = false;
          libraryChanged = true;
          scheduleLibrary();
          notice("Thread duplicated");
          renderStudio();
        }
      }
    });
    const exportBtn = el("button", {
      type: "button", class: "btn", text: "Export MD",
      on: {
        click: () => {
          const rec = WO.createThreadRecord({ id: active.id, createdAt: active.createdAt, title: workingTitle, posts: workingPosts });
          downloadFile(WO.safeFilename(rec.title, "md"), WO.formatThreadMarkdown(rec), "text/markdown;charset=utf-8");
        }
      }
    });
    const delBtn = el("button", {
      type: "button", class: "btn btn-danger",
      text: confirmDeleteId === active.id ? "Confirm delete?" : "Delete thread",
      on: {
        click: async () => {
          if (confirmDeleteId !== active.id) {
            setConfirmDelete(active.id, () => {
              if (get("#studio-dialog").open && studioTab === "threads") renderStudio();
            });
            delBtn.textContent = "Confirm delete?";
            return;
          }
          clearTimeout(confirmDeleteTimer);
          confirmDeleteId = null;
          await store.remove(keyFor(active));
          delete items[keyFor(active)];
          selectedThreadId = null;
          studioDirty = false;
          libraryChanged = true;
          scheduleLibrary();
          notice("Thread deleted");
          renderStudio();
        }
      }
    });

    editorCol.append(
      postsContainer,
      el("div", { class: "soft", text: "Posts are stored locally. Restore any post into X’s native composer to publish your thread step by step." }),
      el("div", { class: "row-actions" }, [addPostBtn, saveBtn, dupBtn, exportBtn, delBtn])
    );
  }

  body.append(el("div", { class: "split" }, [listPane, editorCol]));
}

// ---------- DASHBOARD ----------
function safeInt(n) {
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

function isValidTs(ts) {
  return typeof ts === "number" && Number.isFinite(ts) && ts > 0;
}

function draftPreviewSnippet(draft) {
  const raw = typeof draft?.text === "string" ? draft.text.replace(/\r\n/g, "\n") : "";
  const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
  if (!lines.length) return "Empty draft";
  const titleNorm = (draft?.title || "").trim().toLowerCase();
  const bodyLine = lines.length > 1 && lines[0].toLowerCase() === titleNorm ? lines[1] : lines[0];
  if (bodyLine.toLowerCase() === titleNorm && lines.length === 1) {
    return lines[0].length > 110 ? lines[0].slice(0, 107).trimEnd() + "…" : "";
  }
  return bodyLine.length > 110 ? bodyLine.slice(0, 107).trimEnd() + "…" : bodyLine;
}

function formatRangeLabel(buckets) {
  if (!Array.isArray(buckets) || !buckets.length) return "Last 14 days";
  const first = buckets[0]?.ts;
  const last = buckets[buckets.length - 1]?.ts;
  if (!isValidTs(first) || !isValidTs(last)) return "Last 14 days";
  const f = new Date(first).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const l = new Date(last).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  return `${f} – ${l}`;
}

function renderDashboard(body) {
  const nowMs = Date.now();
  const drafts = getAllDrafts();
  const threads = getAllThreadDrafts();
  const posts = getAllPosts();

  const weekStart = WO.startOfWeekTs(nowMs);
  const draftsThisWeek = drafts.filter(d => isValidTs(d.createdAt) && d.createdAt >= weekStart && d.createdAt <= nowMs + 60000).length;
  const totalDraftWords = drafts.reduce((sum, d) => sum + safeInt(WO.countWords(d.text)), 0);
  const totalThreadBlocks = threads.reduce((sum, t) => sum + safeInt(t.posts?.length), 0);

  const publishedPosts = posts.filter(p => WO.postSource(p) === "published");
  const observedPosts = posts.filter(p => WO.postSource(p) === "observed");
  const archivedPosts = posts.filter(p => WO.postSource(p) === "archived");

  const draftBuckets = WO.computeActivityBuckets([...drafts, ...threads], 14, nowMs);
  const datedPublished = publishedPosts.filter(p => isValidTs(p.date));
  const pubBuckets = WO.computeActivityBuckets(datedPublished, 14, nowMs);

  const days = draftBuckets.map((b, i) => ({
    ts: b.ts,
    label: b.label,
    drafts: safeInt(b.count),
    published: safeInt(pubBuckets[i]?.count),
    total: safeInt(b.count) + safeInt(pubBuckets[i]?.count)
  }));
  const totalDraftActivity = days.reduce((s, d) => s + d.drafts, 0);
  const totalPubActivity = days.reduce((s, d) => s + d.published, 0);
  const hasAnyActivity = totalDraftActivity + totalPubActivity > 0;
  const maxDayTotal = Math.max(1, ...days.map(d => d.total));

  // Header / Introduction
  const subtitle = account
    ? `Local overview of your writing activity for @${account}.`
    : "Local overview of your writing activity.";
  const header = el("div", { class: "dash-head" }, [
    el("div", { class: "dash-head-text" }, [
      el("h3", { class: "dash-title", text: "Writing Dashboard" }),
      el("p", { class: "dash-sub", text: subtitle })
    ]),
    el("div", { class: "dash-head-meta" }, [
      el("span", { class: "dash-range", text: formatRangeLabel(days) }),
      el("button", {
        type: "button",
        class: "btn dash-refresh",
        "aria-label": "Refresh dashboard",
        text: "Refresh",
        on: { click: () => renderStudio() }
      })
    ])
  ]);

  // Tier 1: Primary writing statistics
  const primaryGrid = el("div", { class: "dash-primary-grid" }, [
    statCard(
      drafts.length,
      "Saved drafts",
      totalDraftWords > 0 ? `${totalDraftWords.toLocaleString()} words total` : "No words saved yet",
      true
    ),
    statCard(
      draftsThisWeek,
      "Created this week",
      "Since Monday (local time)",
      true
    ),
    statCard(
      threads.length,
      "Thread drafts",
      threads.length > 0 ? `${totalThreadBlocks} post block${totalThreadBlocks === 1 ? "" : "s"}` : "No threads yet",
      true
    )
  ]);

  // Tier 2: Verified post history strip (distinct from drafting)
  const secondaryStrip = el("div", { class: "dash-secondary-strip" }, [
    miniStat(publishedPosts.length, "Confirmed published", "Published via Home composer"),
    miniStat(observedPosts.length, "Observed on profile", "Verified on your Posts tab"),
    miniStat(archivedPosts.length, "Imported from archive", "From your X archive")
  ]);

  // Optional daily goal (never append null directly to DOM!)
  const todayStart = WO.startOfDayTs(nowMs);
  const todayWords = drafts
    .filter(d => isValidTs(d.updatedAt) && d.updatedAt >= todayStart)
    .reduce((sum, d) => sum + safeInt(WO.countWords(d.text)), 0);
  const goalGoal = safeInt(preferences?.dailyGoal);
  const goalBlock = goalGoal > 0
    ? el("div", { class: "dash-goal" }, [
        el("div", { class: "dash-goal-head" }, [
          el("span", { text: "Daily draft goal" }),
          el("span", { class: "dash-goal-nums", text: `${todayWords.toLocaleString()} / ${goalGoal.toLocaleString()} words` })
        ]),
        el("div", { class: "progress-track", style: "margin:6px 0 0" }, [
          el("div", { class: "progress-fill", style: `width:${Math.min(100, Math.round((todayWords / goalGoal) * 100))}%` })
        ])
      ])
    : null;

  // 14-day Writing Activity Chart
  const defaultReadout = hasAnyActivity
    ? `${totalDraftActivity} draft/thread update${totalDraftActivity === 1 ? "" : "s"} · ${totalPubActivity} confirmed published`
    : "No local activity recorded in the last 14 days.";
  const readoutEl = el("div", { class: "dash-chart-readout", "aria-live": "polite", text: defaultReadout });

  const barsWrap = el("div", { class: "dash-bars", role: "group", "aria-label": "14-day local writing and publishing activity" });
  const resetReadout = () => { readoutEl.textContent = defaultReadout; };

  days.forEach((d, idx) => {
    const isToday = idx === days.length - 1;
    const summaryText = d.total > 0
      ? `${d.label}${isToday ? " (Today)" : ""} — ${d.drafts} draft/thread update${d.drafts === 1 ? "" : "s"}, ${d.published} confirmed published`
      : `${d.label}${isToday ? " (Today)" : ""} — no activity`;
    const draftPct = d.drafts > 0 ? Math.max(8, Math.round((d.drafts / maxDayTotal) * 100)) : 0;
    const pubPct = d.published > 0 ? Math.max(8, Math.round((d.published / maxDayTotal) * 100)) : 0;

    const stack = el("div", { class: "dash-bar-stack" });
    if (d.published > 0) stack.append(el("span", { class: "dash-seg pub", style: `height:${pubPct}%` }));
    if (d.drafts > 0) stack.append(el("span", { class: "dash-seg draft", style: `height:${draftPct}%` }));
    if (d.total === 0) stack.append(el("span", { class: "dash-seg zero" }));

    const col = el("button", {
      type: "button",
      class: "dash-bar-col" + (isToday ? " today" : ""),
      title: summaryText,
      "aria-label": summaryText,
      on: {
        mouseenter: () => { readoutEl.textContent = summaryText; },
        focus: () => { readoutEl.textContent = summaryText; },
        mouseleave: resetReadout,
        blur: resetReadout
      }
    }, [stack]);
    barsWrap.append(col);
  });

  const axisRow = el("div", { class: "dash-chart-axis" }, [
    el("span", { text: days[0]?.label || "" }),
    el("span", { text: days[Math.floor(days.length / 2)]?.label || "" }),
    el("span", { text: "Today" })
  ]);

  const chartCard = el("section", { class: "dash-chart-card", "aria-label": "Writing activity" }, [
    el("div", { class: "dash-chart-top" }, [
      el("h4", { class: "dash-section-title", text: "14-day activity" }),
      el("div", { class: "dash-legend" }, [
        el("span", { class: "dash-legend-item" }, [el("span", { class: "dash-dot draft" }), document.createTextNode("Draft & thread updates")]),
        el("span", { class: "dash-legend-item" }, [el("span", { class: "dash-dot pub" }), document.createTextNode("Confirmed published")])
      ])
    ]),
    readoutEl,
    barsWrap,
    axisRow,
    el("p", {
      class: "dash-note",
      text: "Only local timestamps are counted. Draft updates reflect each draft’s last edit (no multi-day edit log is stored). Observed profile posts are excluded from published bars because X does not prove they were sent through this extension."
    })
  ]);

  // Recently edited drafts
  const recent = drafts.slice(0, 5);
  const recentWrap = el("div", { class: "dash-recent-list" });
  if (!recent.length) {
    recentWrap.append(
      el("div", { class: "dash-empty" }, [
        el("p", { class: "muted", text: "No saved drafts yet. Drafts you save locally will appear here." }),
        el("button", {
          type: "button",
          class: "btn",
          text: "Create a draft",
          on: { click: () => openStudio("drafts") }
        })
      ])
    );
  } else {
    for (const d of recent) {
      const words = safeInt(WO.countWords(d.text));
      const updatedValid = isValidTs(d.updatedAt);
      const timeLabel = updatedValid ? (WO.formatRelativeTime(d.updatedAt, nowMs) || WO.formatShortDate(d.updatedAt)) : "Date unavailable";
      const timeTitle = updatedValid ? WO.formatShortDate(d.updatedAt) : "";
      const preview = draftPreviewSnippet(d);

      const contentChildren = [
        el("span", { class: "dash-recent-title ellipsis", text: d.title || "Untitled draft" })
      ];
      if (preview) {
        contentChildren.push(el("span", { class: "dash-recent-preview ellipsis", text: preview }));
      }
      contentChildren.push(el("span", { class: "dash-recent-meta" }, [
        el("span", { text: timeLabel, title: timeTitle || undefined }),
        el("span", { class: "dash-sep", text: "·" }),
        el("span", { text: `${words} word${words === 1 ? "" : "s"}` })
      ]));

      recentWrap.append(
        el("button", {
          type: "button",
          class: "dash-recent-row",
          on: { click: () => openStudio("drafts", d.id) }
        }, [
          el("div", { class: "dash-recent-main" }, contentChildren),
          el("span", { class: "dash-recent-open", text: "Open →" })
        ])
      );
    }
  }

  const recentSection = el("section", { class: "dash-recent", "aria-label": "Recently edited drafts" }, [
    el("div", { class: "dash-recent-head" }, [
      el("h4", { class: "dash-section-title", text: "Recently edited drafts" }),
      drafts.length > 5
        ? el("button", {
            type: "button",
            class: "dash-link-btn",
            text: `View all ${drafts.length}`,
            on: { click: () => openStudio("drafts") }
          })
        : null
    ]),
    recentWrap
  ]);

  const sections = [header, primaryGrid, secondaryStrip];
  if (goalBlock) sections.push(goalBlock);
  sections.push(chartCard, recentSection);
  body.append(...sections);
}

function statCard(num, label, sub = "", primary = false) {
  const kids = [
    el("div", { class: "num", text: String(safeInt(num)) }),
    el("div", { class: "lbl", text: label })
  ];
  if (sub) kids.push(el("div", { class: "sub", text: sub }));
  return el("div", { class: primary ? "stat-card primary" : "stat-card" }, kids);
}

function miniStat(num, label, hint = "") {
  return el("div", { class: "dash-mini-stat", title: hint || undefined }, [
    el("div", { class: "mini-num", text: String(safeInt(num)) }),
    el("div", { class: "mini-lbl", text: label }),
    hint ? el("div", { class: "mini-hint", text: hint }) : null
  ]);
}

// ---------- FOCUS TIMER ----------
function updateTimerUI() {
  const txt = WO.formatDuration(timerRemaining);
  const chip = get("#timer-chip");
  chip.hidden = !timerRunning && timerRemaining === preferences.focusMinutes * 60;
  get("#timer-chip-label").textContent = timerRunning ? txt + " · focus" : txt + " · paused";
  const face = get("#studio-body")?.querySelector(".timer-face");
  if (face) face.textContent = txt;
}

function stopTimer() {
  timerRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  updateTimerUI();
}

function startTimer() {
  if (timerRunning) return;
  if (timerRemaining <= 0) timerRemaining = preferences.focusMinutes * 60;
  timerRunning = true;
  timerInterval = setInterval(() => {
    timerRemaining -= 1;
    if (timerRemaining <= 0) {
      timerRemaining = 0;
      stopTimer();
      notice("Focus session complete.");
    }
    updateTimerUI();
  }, 1000);
  updateTimerUI();
}

function renderTimer(body) {
  const presets = [15, 25, 45].map(mins =>
    el("button", {
      type: "button",
      class: "btn",
      "aria-pressed": String(preferences.focusMinutes === mins),
      text: `${mins} min`,
      on: {
        click: () => {
          stopTimer();
          timerRemaining = mins * 60;
          savePreferences({ focusMinutes: mins });
          updateTimerUI();
          renderStudio();
        }
      }
    })
  );
  body.append(
    el("div", { class: "timer-face", text: WO.formatDuration(timerRemaining) }),
    el("div", { class: "row-actions", style: "justify-content:center;margin-bottom:14px" }, [
      el("button", {
        type: "button", class: "btn btn-accent", text: timerRunning ? "Pause" : "Start session",
        on: { click: () => { timerRunning ? stopTimer() : startTimer(); renderStudio(); } }
      }),
      el("button", {
        type: "button", class: "btn", text: "Reset",
        on: { click: () => { stopTimer(); timerRemaining = preferences.focusMinutes * 60; updateTimerUI(); renderStudio(); } }
      })
    ]),
    el("div", { class: "row-actions", style: "justify-content:center" }, presets),
    el("p", { class: "soft", style: "text-align:center;margin-top:16px", text: "A quiet local session timer. No sounds, popups, or streaks." })
  );
}

// ---------- PREFERENCES ----------
function renderPreferences(body) {
  const seg = (options, current, onPick) => el("div", { class: "seg" }, options.map(([val, label]) =>
    el("button", {
      type: "button",
      "aria-pressed": String(current === val),
      text: label,
      on: { click: async () => { await onPick(val); renderStudio(); } }
    })
  ));

  const grid = el("div", { class: "pref-grid" }, [
    el("div", { class: "pref-row" }, [
      el("label", { text: "Theme" }),
      seg([["dark", "Dark"], ["light", "Light"]], preferences.theme, val => {
        const patch = { theme: val };
        if (val === "dark" && preferences.wallpaper === "paper") patch.wallpaper = "night";
        return savePreferences(patch);
      })
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: "Typography" }),
      seg([["sans", "Sans"], ["serif", "Serif"], ["mono", "Mono"]], preferences.fontFamily, val => savePreferences({ fontFamily: val }))
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: "Font size" }),
      seg([[15, "Small (15px)"], [17, "Medium (17px)"], [19, "Large (19px)"]], preferences.fontSize, val => savePreferences({ fontSize: val }))
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: "Editor width" }),
      seg([["narrow", "Narrow"], ["comfortable", "Comfortable"], ["wide", "Wide"]], preferences.editorWidth, val => savePreferences({ editorWidth: val }))
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: "Spacing" }),
      seg([["compact", "Compact"], ["comfortable", "Comfortable"]], preferences.spacing, val => savePreferences({ spacing: val }))
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: "Character limit display" }),
      seg([["standard", "280 (Standard)"], ["premium", "25,000 (Long-form)"]], preferences.charLimitMode, val => savePreferences({ charLimitMode: val })),
      el("span", { class: "soft", text: "Display only. Does not verify X subscription status." })
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: `Sidebar width: ${preferences.sidebarWidth}px` }),
      el("input", {
        type: "range", min: "220", max: "480", step: "10",
        value: String(preferences.sidebarWidth),
        "aria-label": "Sidebar width in pixels",
        on: { input: e => { resize(Number(e.target.value)); savePreferences({ sidebarWidth: Number(e.target.value) }); } }
      })
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: "Optional daily word goal (0 = off)" }),
      el("input", {
        class: "field-input", type: "number", min: "0", max: "50000", step: "50",
        value: String(preferences.dailyGoal || 0),
        "aria-label": "Daily word goal",
        on: { change: e => savePreferences({ dailyGoal: Math.max(0, Number(e.target.value) || 0) }) }
      })
    ])
  ]);

  const bgRow = el("div", { class: "row-actions", style: "margin-top:14px" }, [
    el("button", { type: "button", class: "btn", text: "Choose background illustration…", on: { click: () => { get("#studio-dialog").close(); get("#wallpapers").click(); } } })
  ]);

  body.append(grid, bgRow);
}

// ---------- BACKUP & EXPORT ----------
function renderBackup(body) {
  const drafts = getAllDrafts();
  const threads = getAllThreadDrafts();
  const posts = getAllPosts();
  const statusEl = el("p", { class: "muted", text: "" });

  const exportJson = el("button", {
    type: "button", class: "btn btn-accent", text: "Export JSON backup",
    on: {
      click: () => {
        const backup = WO.buildBackup({ account, items, preferences, focusEnabled });
        const dateTag = new Date().toISOString().slice(0, 10);
        downloadFile(
          WO.safeFilename(`x-writing-studio-backup-${account || "local"}-${dateTag}`, "json"),
          JSON.stringify(backup, null, 2),
          "application/json"
        );
        statusEl.textContent = `Exported ${drafts.length} drafts, ${threads.length} threads, and ${posts.length} posts.`;
      }
    }
  });

  const exportMd = el("button", {
    type: "button", class: "btn", text: "Export all drafts (.md)",
    on: {
      click: () => {
        const dateTag = new Date().toISOString().slice(0, 10);
        downloadFile(
          WO.safeFilename(`x-writing-studio-drafts-${account || "local"}-${dateTag}`, "md"),
          WO.formatAllDraftsMarkdown(drafts),
          "text/markdown;charset=utf-8"
        );
        statusEl.textContent = `Exported ${drafts.length} drafts as Markdown.`;
      }
    }
  });

  const backupInput = get("#backup-file");
  let overwriteMode = false;

  const importMerge = el("button", {
    type: "button", class: "btn", text: "Import backup (merge safely)",
    on: { click: () => { overwriteMode = false; backupInput.click(); } }
  });
  const importReplace = el("button", {
    type: "button", class: "btn btn-danger", text: "Restore backup (replace matching)",
    on: { click: () => { overwriteMode = true; backupInput.click(); } }
  });

  backupInput.onchange = async () => {
    const file = backupInput.files?.[0];
    backupInput.value = "";
    if (!file) return;
    if (!loaded || !account) {
      statusEl.textContent = "Sign in to X so we know which account library to restore into.";
      return;
    }
    let text;
    try {
      text = await file.text();
    } catch {
      statusEl.textContent = "Couldn’t read the selected file.";
      return;
    }
    const result = WO.validateBackup(text);
    if (!result.ok) {
      statusEl.textContent = result.error;
      return;
    }
    const b = result.backup;
    const toWrite = {};
    let added = 0;
    let skipped = 0;

    for (const d of b.drafts) {
      const k = keyFor(d);
      if (!overwriteMode && items[k]) { skipped += 1; continue; }
      toWrite[k] = d;
      added += 1;
    }
    for (const t of b.threadDrafts) {
      const k = keyFor(t);
      if (!overwriteMode && items[k]) { skipped += 1; continue; }
      toWrite[k] = t;
      added += 1;
    }
    for (const p of b.posts) {
      const k = keyFor(p);
      if (!overwriteMode && items[k]) { skipped += 1; continue; }
      toWrite[k] = p;
      added += 1;
    }
    try {
      const entries = Object.entries(toWrite);
      for (let i = 0; i < entries.length; i += 500) {
        await store.set(Object.fromEntries(entries.slice(i, i + 500)));
      }
      if (b.preferences) await savePreferences(b.preferences);
      if (typeof b.focusEnabled === "boolean") await requestToggleFocus(b.focusEnabled);
      statusEl.textContent = `Restored ${added} items${skipped ? ` (${skipped} existing items preserved)` : ""}.`;
      notice("Backup imported");
    } catch {
      statusEl.textContent = "Import failed while saving to Chrome storage.";
    }
  };

  body.append(
    el("div", { class: "pref-row", style: "margin-bottom:12px" }, [
      el("label", { text: `Local library for @${account || "unknown"}` }),
      el("p", { class: "muted", text: `${drafts.length} drafts · ${threads.length} thread drafts · ${posts.length} posts. Everything lives strictly in Chrome local storage on this device.` }),
      el("div", { class: "row-actions" }, [exportJson, exportMd])
    ]),
    el("div", { class: "pref-row" }, [
      el("label", { text: "Restore from a previous backup" }),
      el("p", { class: "muted", text: "Merge keeps all existing drafts untouched and only adds missing IDs. Restore replaces records with matching IDs after validating the JSON schema." }),
      el("div", { class: "row-actions" }, [importMerge, importReplace]),
      statusEl
    ])
  );
}

// ---------- SHORTCUTS ----------
function renderShortcuts(body) {
  const rows = [
    ["Alt + Shift + F", "Toggle focus mode ON / OFF (global extension command)"],
    ["Alt + Shift + W", "Open sidebar and focus the writer (global extension command)"],
    ["Ctrl / Cmd + Shift + S", "Save current composer text as a local draft"],
    ["Ctrl / Cmd + Shift + E", "Create a new blank draft"],
    ["Ctrl / Cmd + Shift + D", "Open Draft Manager"],
    ["Ctrl / Cmd + Shift + K", "Toggle sidebar search"],
    ["Escape", "Close active modal or search bar"],
    ["Arrow Left / Right", "Resize sidebar (when resize handle is focused)"]
  ];
  const list = el("div", { class: "shortcut-list" }, rows.map(([key, desc]) =>
    el("div", { class: "shortcut-row" }, [
      el("span", { text: desc }),
      el("kbd", { class: "kbd", text: key })
    ])
  ));
  body.append(
    list,
    el("p", { class: "soft", style: "margin-top:12px", text: "Global commands can be rebound anytime at chrome://extensions/shortcuts. Shortcuts avoid single-key bindings used by X." })
  );
}

// In-page keyboard shortcuts (conflict-free with X single-key shortcuts)
document.addEventListener("keydown", event => {
  if (!focusEnabled) return;
  const mod = event.ctrlKey || event.metaKey;
  if (!mod || !event.shiftKey || event.altKey) return;
  const k = event.key.toLowerCase();
  if (k === "s") {
    event.preventDefault();
    if (typeof manualSaveComposer === "function") manualSaveComposer();
  } else if (k === "e") {
    event.preventDefault();
    if (typeof openDraft === "function") openDraft(null);
  } else if (k === "d") {
    event.preventDefault();
    openStudio("drafts");
  } else if (k === "k") {
    event.preventDefault();
    if (!expanded) { expanded = true; layout(); }
    const bar = get("#filter-bar");
    if (bar.hidden) toggleSearch();
    else searchInput.focus();
  }
});
