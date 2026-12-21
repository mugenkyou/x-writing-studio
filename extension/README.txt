X Writing Studio 1.1.0
https://github.com/mugenkyou/x-writing-studio
License: MIT

INSTALL / UPDATE
Load the unzipped "extension" folder in chrome://extensions with Developer mode enabled. Keep the folder in place. When upgrading, replace the files, click Reload on the extension card, and refresh any open X tabs. Existing drafts, post history, wallpaper, and sidebar width are preserved and migrated automatically.

FOCUS MODE (ON / OFF)
Toggle distraction-free mode anytime using:
- The Chrome toolbar icon (amber border = ON, muted icon + OFF badge = OFF)
- The ON/OFF switch inside the sidebar header
- The global shortcut Alt+Shift+F (rebindable at chrome://extensions/shortcuts)

Both controls share one persisted setting synced across all open X tabs and browser restarts. Turning Focus Mode OFF restores normal X cleanly and removes injected styles, bars, and attributes.

WRITING STUDIO & DRAFTS
Write in X's native composer (supports both classic DraftJS X and the new native textarea X layout). X keeps ownership of Post, media, polls, and scheduling.
The companion bar below the composer shows weighted X character count (URLs count as 23 characters), remaining characters, word count, progress meter, and autosave status.
- Autosave runs locally ~1.2 seconds after pausing typing.
- Save draft (or Ctrl/Cmd+Shift+S) saves immediately.
- New post saves non-empty text before clearing the composer.
- Switching drafts refuses to discard attachments or polls.
- Open Writer -> Draft manager (or Ctrl/Cmd+Shift+D) to create, edit, rename, duplicate, search, export (.txt/.md), delete, or restore drafts to the X composer.

THREAD STUDIO
Open Writer -> Thread studio to draft multi-post threads locally. Add, edit, reorder, delete, duplicate, export as Markdown, copy individual posts, or send any post into X's native composer to publish step by step.

DASHBOARD & FOCUS TIMER
Writer -> Writing dashboard displays local stats only: total drafts, drafts created this week, thread drafts, 14-day local activity, optional daily word goal, and posts separated into Confirmed published, Observed, and Archived.
Writer -> Focus timer provides a quiet local 15 / 25 / 45 minute countdown without popups or sounds.

PERSONALIZATION
Drag the sidebar edge (220–480 px), focus it and use arrow keys, or double-click to reset to 270 px.
Open Writer -> Backgrounds for 12 still illustrations, plain Charcoal, or Warm Paper.
Open Writer -> Preferences for Dark/Light theme, Sans/Serif/Mono font, font size, editor width, compact/comfortable spacing, character limit display (280 or 25,000), sidebar width, and optional daily word goal.

X ARCHIVE IMPORT
Open Writer -> Import X archive. Select tweets.js and any tweets-part*.js files from the data folder of your unzipped X archive. Files are parsed strictly as JSON data on your device (never executed). HTML entities are decoded, replies and retweets are filtered, duplicates are skipped, and progress is shown inline.

BACKUP & EXPORT
Open Writer -> Backup & export to save a validated JSON backup (drafts, threads, posts, preferences, focus state) or export all drafts as Markdown. Restoring defaults to Merge safely so existing drafts are preserved and accepts both x-writing-studio-backup and legacy write-only-for-x-backup JSON files. Always export a backup before uninstalling the extension — Chrome clears local storage on removal.

PRIVACY & TROUBLESHOOTING
Only "storage" and "unlimitedStorage" permissions are used. No remote requests, analytics, API keys, or external servers exist. If X changes its interface and the composer fails to appear, toggle Focus Mode OFF to use normal X and check for an extension update.
