import type { Metadata } from "next";
import { Doc } from "@/components/Doc";
import { EMAIL, GITHUB } from "@/lib/links";

export const metadata: Metadata = { title: "Privacy Policy · Write Only for X" };

export default function Privacy() {
  return (
    <Doc title="Privacy Policy" updated="21 December 2026">
      <h2>Introduction</h2>
      <p>This policy covers the Write Only for X browser extension, shown in Chrome as “X Writing Studio”, and this website. It is an independent, open-source project and is not affiliated with X Corp.</p>
      <p>In short: the extension reads parts of the X pages you open so it can work, keeps what it saves in your browser, and does not send it to the developer or anyone else.</p>

      <h2>Information the extension accesses</h2>
      <p>The extension runs only on <code>x.com</code> and <code>twitter.com</code>, including their <code>www</code> addresses. On those pages it reads:</p>
      <ul>
        <li>The handle of the signed-in account, to keep each account’s library separate.</li>
        <li>Text in the X composer, to count characters, autosave drafts and notice what you publish.</li>
        <li>Posts shown on the page: author, post ID, date and text. It uses this to recognise your own posts and hide other content.</li>
        <li>Page layout and address, to hide the timeline, trends and suggestions.</li>
      </ul>
      <p>It does not read your password, authentication tokens or direct messages as data to store.</p>

      <h2>Information stored on your device</h2>
      <p>The extension uses Chrome’s storage (<code>chrome.storage.local</code>) for drafts, thread drafts, your own posts, preferences such as theme and sidebar width, and whether focus mode is on. It briefly uses session storage to remember which draft to open after a page load; only the draft’s ID and your handle are held there.</p>

      <h2>Drafts</h2>
      <p>Drafts and thread drafts contain whatever you write. They are saved when you save them, by autosave while you type, and when you move away from unsaved text. You can edit, export or delete them.</p>

      <h2>Post history</h2>
      <p>While focus mode is on, the extension can save your own original posts as you view your profile, and posts you publish from the Home composer. Each is stored on your device with its ID, date and text. Other people’s posts and your replies are not added to this history.</p>

      <h2>Imported X archives</h2>
      <p>You may choose to import <code>tweets.js</code> files from your X archive. Only the files you select are read. They are parsed as data on your device and never executed. Replies and retweets are skipped. Nothing is uploaded. Select only files from your own account.</p>

      <h2>Chrome permissions</h2>
      <ul>
        <li><code>storage</code>: to save your drafts, posts and settings.</li>
        <li><code>unlimitedStorage</code>: so a large archive or draft library fits.</li>
        <li>Access to X’s domains: so the extension can change and read those pages.</li>
      </ul>

      <h2>Third-party services</h2>
      <p>X is a separate service with its own <a href="https://x.com/en/privacy">privacy policy</a>. Anything you post, and your use of X, is collected and processed by X under its terms. The extension does not control that. X may still load timeline content in the background while it is hidden.</p>
      <p>The extension includes no analytics, advertising or other third-party services.</p>

      <h2>Data sent elsewhere</h2>
      <p>The extension makes no network requests to the developer or to third parties, and your stored data is not sold, shared or transmitted. Text leaves your device when you publish it on X. Exports are files saved to your computer, and copy actions place text on your clipboard; what happens to those is up to you.</p>

      <h2>Cookies and tracking</h2>
      <p>The extension sets no cookies and does no tracking. This website has no analytics, advertising cookies or forms. Its hosting provider may keep standard server logs, such as IP address and browser type. Downloads and the repository are served by GitHub, under <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.</p>

      <h2>Retention and deletion</h2>
      <p>Data stays in your browser until you remove it; nothing expires automatically. Drafts and thread drafts can be deleted individually. Imported and collected posts cannot currently be deleted one by one: removing the extension deletes them along with everything else.</p>

      <h2>Uninstalling</h2>
      <p>Removing the extension makes Chrome delete its stored data. This cannot be undone. Export a backup first if you want to keep your writing. Files you have already exported stay on your computer, and posts on X are not affected.</p>

      <h2>Your choices and rights</h2>
      <p>You can turn focus mode off, which stops post collection; export your library; delete drafts; or remove the extension. Because the developer never receives your stored data, the developer cannot access, correct or delete it for you. If you email us, you can ask for that correspondence to be deleted. You may have further rights under the law where you live.</p>

      <h2>Security</h2>
      <p>Data is kept in your browser profile. The extension does not add its own encryption, so anyone with access to your computer or browser profile may be able to read it, and exported files are plain text. The sidebar is isolated from the page’s own scripts, but no software can promise complete security. Websites on X’s domains may be able to detect that the extension is installed.</p>

      <h2>Limited use</h2>
      <p>Information accessed by the extension is used only to provide its writing features. The use of information received from Chrome APIs adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements.</p>

      <h2>Children</h2>
      <p>The extension is not directed at children under 13, or below the minimum age X requires where you live, and the developer does not knowingly receive information from them.</p>

      <h2>Changes to this policy</h2>
      <p>Changes will be posted on this page with a new date. The history of the page is visible in the <a href={GITHUB}>public repository</a>.</p>

      <h2>Contact</h2>
      <p>Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. See also <a href="/support">Support</a> and the <a href="/terms">Terms of Service</a>.</p>
    </Doc>
  );
}
