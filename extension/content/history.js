// Read X archive files strictly as data. Never execute imported JavaScript.
const archiveFiles = get("#files");
const archiveDialog = get("#archive-dialog");
const archiveBody = get("#archive-body");

get("#archive-close").addEventListener("click", () => archiveDialog.close());

function renderArchiveIntro() {
  archiveBody.replaceChildren(
    el("p", { class: "muted", text: loaded ? `Importing original posts for @${account}.` : "Waiting for your X profile…" }),
    el("p", { class: "muted", text: "Open the data folder inside your unzipped X archive and select tweets.js (plus any tweets-part*.js files together). Only choose files from your own account. Everything is parsed locally and HTML entities are decoded." }),
    el("p", { class: "soft", text: "Replies and retweets are automatically skipped. Existing archived posts with the same ID are skipped unless updated." }),
    el("div", { class: "row-actions", style: "margin-top:14px" }, [
      el("button", {
        type: "button",
        class: "btn btn-accent",
        text: "Select archive files…",
        disabled: !loaded,
        on: { click: () => archiveFiles.click() }
      }),
      el("button", {
        type: "button",
        class: "btn",
        text: "Cancel",
        on: { click: () => archiveDialog.close() }
      })
    ])
  );
}

get("#import").addEventListener("click", () => {
  if (!loaded) return notice("Waiting for your X profile.");
  renderArchiveIntro();
  archiveDialog.showModal();
});

archiveFiles.addEventListener("change", async () => {
  const name = account;
  const chosen = Array.from(archiveFiles.files || []);
  archiveFiles.value = "";
  if (!chosen.length) return;

  const statusText = el("p", { class: "muted", text: `Reading ${chosen.length} file(s)…` });
  const barFill = el("div", { class: "progress-fill" });
  const detailText = el("p", { class: "soft", text: "" });
  const closeBtn = el("button", { type: "button", class: "btn", text: "Close", disabled: true, on: { click: () => archiveDialog.close() } });

  archiveBody.replaceChildren(
    statusText,
    el("div", { class: "progress-track" }, [barFill]),
    detailText,
    el("div", { class: "row-actions", style: "margin-top:12px" }, [closeBtn])
  );

  const entries = new Map();
  let skippedTotal = 0;
  let duplicateTotal = 0;
  const errors = [];

  for (let fi = 0; fi < chosen.length; fi++) {
    const file = chosen[fi];
    statusText.textContent = `Parsing ${file.name} (${fi + 1}/${chosen.length})…`;
    barFill.style.width = `${Math.round(((fi + 0.5) / chosen.length) * 55)}%`;
    try {
      const source = await file.text();
      const parsed = WO.parseArchiveSource(source, name);
      skippedTotal += parsed.skipped;
      for (const row of parsed.posts) {
        const key = name + ":threads:" + row.id;
        if (entries.has(key) || items[key]?.archive || items[key]?.published) {
          duplicateTotal += 1;
          continue;
        }
        entries.set(key, row);
      }
    } catch (err) {
      errors.push(`${file.name}: ${err.message || "Invalid file"}`);
    }
  }

  if (name !== account) {
    statusText.textContent = "Account changed. Import cancelled.";
    closeBtn.disabled = false;
    return;
  }

  if (!entries.size) {
    barFill.style.width = "100%";
    statusText.textContent = errors.length
      ? "No valid posts imported."
      : `No new posts found (${duplicateTotal} already imported, ${skippedTotal} replies/retweets skipped).`;
    detailText.textContent = errors.join(" · ");
    closeBtn.disabled = false;
    return;
  }

  const pairs = Array.from(entries);
  try {
    for (let i = 0; i < pairs.length; i += 1000) {
      if (name !== account) throw new Error("Account changed.");
      await store.set(Object.fromEntries(pairs.slice(i, i + 1000)));
      const pct = 55 + Math.round(((i + 1000) / pairs.length) * 45);
      barFill.style.width = `${Math.min(100, pct)}%`;
      statusText.textContent = `Saving ${Math.min(i + 1000, pairs.length)} of ${pairs.length} posts…`;
    }
    barFill.style.width = "100%";
    statusText.textContent = `Imported ${pairs.length} posts for @${name}.`;
    const parts = [];
    if (duplicateTotal) parts.push(`${duplicateTotal} duplicates skipped`);
    if (skippedTotal) parts.push(`${skippedTotal} replies/retweets filtered`);
    if (errors.length) parts.push(`Errors: ${errors.join("; ")}`);
    detailText.textContent = parts.join(" · ");
    notice(`Imported ${pairs.length} posts for @${name}`);
  } catch (err) {
    statusText.textContent = "Import incomplete: " + (err.message || "Storage error.");
    detailText.textContent = "Check available disk space and try again.";
  } finally {
    closeBtn.disabled = false;
  }
});
