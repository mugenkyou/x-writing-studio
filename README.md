<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-white.png">
  <img src="web/public/mark-black.svg" width="120" alt="X Writing Studio logo">
</picture>

# X Writing Studio

**Write on X. Skip the scroll.**

A Chrome extension that turns X into a quiet writing desk: no timeline, no trends,<br>
the real composer, and drafts that stay on your computer.

[Add to Chrome](https://chromewebstore.google.com/detail/x-writing-studio/jcaicebkgiagckijajcpnhhinpmilddp) · [Install](#install) · [Features](#features) · [Shortcuts](#shortcuts) · [Privacy](#privacy)

</div>

![The writing desk: drafts in the sidebar, X's composer over an illustrated street](docs/screenshot.webp)

## Why

Opening X to write one thought usually ends in twenty minutes of reading other people's. X Writing Studio takes the feed away and leaves the part you came for.

## Features

| | |
| --- | --- |
| **Focus mode** | One switch in the toolbar, sidebar or keyboard. Off gives you normal X back. |
| **Native composer** | You write in X's own box, so media, polls and scheduling keep working. |
| **Live counter** | X-weighted characters (links count as 23), word count and autosave. |
| **Drafts** | Search, rename, duplicate, restore, export as TXT or Markdown. |
| **Threads** | Build, reorder and check each post, then send them into X one at a time. |
| **Your posts** | Import your X archive, or collect posts as you visit your profile. |
| **Dashboard and timer** | Local writing stats and a 15, 25 or 45 minute timer. |
| **Make it yours** | 12 illustrations, Charcoal or Warm Paper, dark or light, sans, serif or mono. |
| **Backups** | Export and import everything as JSON. |

## Install

**[Add it from the Chrome Web Store](https://chromewebstore.google.com/detail/x-writing-studio/jcaicebkgiagckijajcpnhhinpmilddp)**, or install it by hand:

1. [Download the ZIP](https://github.com/mugenkyou/x-writing-studio/releases/download/v1.1.0/write-only-for-x-v1.1.0.zip) and unzip it somewhere permanent.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the **`extension`** folder.
4. Open or refresh [x.com/home](https://x.com/home).

**Updating:** replace the files in the same folder, click **Reload** on the extension card, then refresh your X tabs.

## Shortcuts

| Keys | Action |
| --- | --- |
| `Alt` `Shift` `F` | Focus mode on or off |
| `Alt` `Shift` `W` | Open the sidebar and start writing |
| `Ctrl/Cmd` `Shift` `S` | Save draft |
| `Ctrl/Cmd` `Shift` `E` | New draft |
| `Ctrl/Cmd` `Shift` `D` | Draft manager |
| `Ctrl/Cmd` `Shift` `K` | Search the sidebar |
| `Esc` | Close |

Rebind the two `Alt` shortcuts at `chrome://extensions/shortcuts`.

## Privacy

- Asks only for `storage` and `unlimitedStorage`.
- No server, account, analytics or API keys. The extension makes no network requests of its own.
- Drafts, threads, settings and imported posts live in `chrome.storage.local`, separated by account.

X itself still runs under its own policies.

## Good to know

- **Export a backup before removing the extension.** Chrome deletes its data with it.
- A change to X's page layout can break styling or composer detection until the extension is updated.
- Threads are not published automatically.
- X may still load hidden feed content while focus mode is on.

## Development

```
extension/
  background/    service worker
  content/       scripts and styles injected into X
  wallpapers/    backgrounds
  icons/
web/             the landing page (Next.js)
```

The extension has no build step: edit, then reload it in `chrome://extensions`.

```sh
cd web && npm install && npm run dev   # website
```

## License

[MIT](LICENSE). Not affiliated with X Corp.
