# Write Only for X v1.0.0 — Initial Release

A local-first writing desk on top of X. Hide the timeline and trends, keep X's own composer, and keep your drafts on your computer.

The extension appears in Chrome as **X Writing Studio**.

## Features
- Focus mode, toggled from the toolbar icon, the sidebar or `Alt+Shift+F`
- X's native composer with weighted character count, word count and autosave
- Local draft library: search, rename, duplicate, restore, export as TXT or Markdown
- Thread drafts with reorderable posts, sent into X one at a time
- Writing dashboard and a 15 / 25 / 45 minute focus timer
- Import of your X archive, and JSON backup and restore
- Still backgrounds, dark and light themes, and type and layout settings

## Privacy
Only the `storage` and `unlimitedStorage` permissions are requested. The extension has no server, account or analytics, and keeps its data in `chrome.storage.local`. X itself still operates under its own policies.

## Install
1. Download `write-only-for-x-v1.0.0.zip` and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click **Load unpacked**, choose the `extension` folder, then open or refresh x.com/home.

## Update
Replace the files in the same folder, click **Reload** on the extension card, and refresh open X tabs.

Coming from a 4.x build? This release is numbered 1.0.0. Export a backup first, and reload in place rather than removing the extension.

## Known limitations
- Changes to X's page structure can affect styling or composer detection.
- Publishing, media, polls and scheduling stay with X. Threads are not auto-published.
- X may still load hidden feed content while focus mode is on.
- Removing the extension deletes its local data.
