import type { Metadata } from "next";
import { Doc } from "@/components/Doc";
import { GITHUB, RELEASES, STORE_URL, VERSION, ZIP } from "@/lib/links";

export const metadata: Metadata = { title: "Download and install · Write Only for X" };

export default function Download() {
  return (
    <Doc title="Download and install">
      <p>The easiest way is to <a href={STORE_URL}>add it from the Chrome Web Store</a>.</p>
      <p>To install version {VERSION} by hand on desktop Google Chrome, follow the steps below. It takes about two minutes.</p>
      <p><a href={ZIP}>Download write-only-for-x-v{VERSION}.zip</a> or see all <a href={RELEASES}>GitHub releases</a>.</p>

      <h2>What’s new in v{VERSION}</h2>
      <ul>
        <li>Editorial <strong>My profile</strong> view with real X data, native actions, and responsive dark/light styling.</li>
        <li>Redesigned <strong>Writing Dashboard</strong> with a 14-day activity chart (draft updates vs confirmed publishes) and fixed empty/goal states.</li>
        <li>Stricter <strong>My posts</strong> vs <strong>Drafts</strong> separation (excludes reposts, replies, Home posts, and other profiles without deleting local data).</li>
        <li>Newest-first post ordering, even when X omits timestamps, plus a subtle Star on GitHub link in the sidebar footer.</li>
      </ul>

      <h2>Download and extract</h2>
      <p>Download the ZIP and extract it into a folder you will keep, not one you clean out regularly. Inside is a folder named <code>extension</code> containing <code>manifest.json</code>.</p>
      <p>You can also download the whole repository from <a href={GITHUB}>GitHub</a> (Code, then Download ZIP). The <code>extension</code> folder is at its top level.</p>

      <h2>Install</h2>
      <ol>
        <li>Open <code>chrome://extensions</code>.</li>
        <li>Turn on <strong>Developer mode</strong> (top right).</li>
        <li>Click <strong>Load unpacked</strong>.</li>
        <li>Select the <code>extension</code> folder.</li>
        <li>Open or refresh <a href="https://x.com/home">x.com</a>.</li>
        <li>Click the extension’s toolbar icon to switch focus mode off or on. Pin it from the puzzle-piece menu if you do not see it.</li>
      </ol>
      <p>It works on <code>x.com</code> and <code>twitter.com</code>.</p>

      <h2>Update</h2>
      <ol>
        <li>Export a backup from <strong>Writer, then Backup &amp; export</strong>.</li>
        <li>Download the newer release and replace the files in the same folder.</li>
        <li>On <code>chrome://extensions</code>, click <strong>Reload</strong> on the extension’s card.</li>
        <li>Refresh your X tabs.</li>
      </ol>
      <p>Do not remove the extension to update it: removing it deletes your drafts.</p>

      <h2>Troubleshooting</h2>
      <h3>The extension does not appear</h3>
      <p>Check Developer mode is on, it is enabled on <code>chrome://extensions</code>, and pin it from the puzzle-piece menu.</p>
      <h3>Load unpacked shows an error</h3>
      <p>Select the folder that directly contains <code>manifest.json</code>, not the ZIP or the folder above it. If files are missing, extract the ZIP again.</p>
      <h3>Permissions or site access</h3>
      <p>Open the extension’s Details page and allow it on <code>x.com</code> and <code>twitter.com</code> under Site access. Then refresh the tab.</p>
      <h3>Nothing changes on X</h3>
      <p>Click the toolbar icon or press <code>Alt+Shift+F</code> to turn focus mode on, then refresh.</p>
      <h3>You have an old version</h3>
      <p>Compare the version on <code>chrome://extensions</code> with the latest release. Make sure you replaced the folder Chrome actually loads.</p>
      <h3>X looks broken or the composer is missing</h3>
      <p>X may have changed its page. Turn focus mode off to get normal X back, check for a newer release, and <a href="/support">report the problem</a>.</p>
    </Doc>
  );
}
