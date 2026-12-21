# Write Only for X v1.1.0

Refined personal profile reading, stricter **My posts** vs **Drafts** classification, newest-first post ordering, and a redesigned **Writing Dashboard**.

The extension appears in Chrome as **X Writing Studio**.

## What's new
- **Editorial My Profile view**: Refined minimal dark/light portfolio header (avatar alignment, display-name hierarchy, bio, location, website, join date via `/about` or `UserJoinDate`), inline no-banner layout, dot-separated metadata, crisp tab underlines, quieter bylines, comfortable reading-archive feed rhythm, and responsive mobile breakpoints. Fixed `UserUrl` selector returning the wrapper element instead of the inner link.
- **Redesigned Writing Dashboard**: Fixed the visible `null` bug when no daily word goal is set, added safe timestamp/number guards (never displays `null`, `undefined`, `NaN`, or `Invalid Date`), tiered primary writing stats vs verified post history, added a real 14-day activity chart separating draft/thread updates from confirmed published posts (with hover/keyboard-focus readout and zero-activity state), and enriched recently edited drafts with body previews and `Open →` actions.
- **Strict My posts vs Drafts separation**:
  - `collectThreads()` only collects on your own profile `Posts` tab (`route.profilePosts`), never on Home, other users' profiles, Replies, or Reposts tabs.
  - Added `isRepost()` detection and hardened `readArticle()` to reject embedded quoted cards, promoted modules, reserved handles, cross-origin links, multi-article `<li>` fallbacks, and mismatched `User-Name` handles. Missing `<time>` no longer fabricates `Date.now()`.
  - Hardened publish confirmation so failed/error toasts and empty `"Media post"` placeholders never create false published entries.
  - Added `WO.isVerifiedMyPost()` to keep unverified legacy `observed` entries hidden from confirmed **My posts** without deleting any local data from Chrome storage.
  - Archive imports now verify optional `tweet.user.screen_name`, skip `in_reply_to_screen_name`, and stamp `author` + `verified: true` while preserving `source: "archived"`.
- **Newest-first ordering**: Added `WO.comparePostsNewestFirst()` using timestamps and falling back to X Snowflake ID order so posts without `<time>` no longer display oldest-first.
- **Sidebar GitHub link**: Added a small static **Star on GitHub** link beneath the sidebar footer (`https://github.com/mugenkyou/x-writing-studio`), and fixed the sidebar click handler so external `target="_blank"` links open properly instead of navigating inside `x.com`.

## Privacy
Only the `storage` and `unlimitedStorage` permissions are requested. No server, account, API keys, or analytics. All drafts, threads, history, and preferences stay locally in `chrome.storage.local`.

## Install
1. Download `write-only-for-x-v1.1.0.zip` and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click **Load unpacked**, choose the `extension` folder, then open or refresh `x.com/home`.

## Update
Replace the files in the same folder, click **Reload** on the extension card, and refresh open X tabs. Visit your own profile `Posts` tab once so any legitimate legacy observed posts are re-verified.

## Known limitations
- X's newer Tailwind DOM omits `data-testid` attributes for `bio`, `location`, and `website`, so those appear only when present in the page DOM.
- Draft activity chart bars reflect each draft's most recent local edit timestamp (no multi-day edit log is stored).
- Publishing, media, polls, and scheduling remain owned by X. Threads are not auto-published.
