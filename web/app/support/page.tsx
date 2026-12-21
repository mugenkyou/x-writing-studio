import type { Metadata } from "next";
import { Doc } from "@/components/Doc";
import { EMAIL, GITHUB, ISSUES, RELEASES } from "@/lib/links";

export const metadata: Metadata = { title: "Support · Write Only for X" };

export default function Support() {
  return (
    <Doc title="Support and contact">
      <p>Write Only for X is an independently maintained open-source project. Help is given as time allows, so no response time is promised.</p>
      <h2>Contact</h2>
      <p>Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> for problems, questions or feedback. Bugs are best filed as <a href={ISSUES}>GitHub issues</a> so others can find them. Installation help is on the <a href="/download">Download</a> page.</p>
      <h2>Reporting a bug</h2>
      <p>Please include:</p>
      <ul>
        <li>Chrome version</li>
        <li>Extension version</li>
        <li>Operating system</li>
        <li>Steps to reproduce</li>
        <li>What you expected</li>
        <li>What actually happened</li>
        <li>Screenshots, where they help</li>
      </ul>
      <p><strong>Do not send passwords, authentication tokens, private messages or sensitive account information.</strong> Check screenshots for these, and for drafts you would not want public. GitHub issues are visible to everyone.</p>
      <h2>Feature requests</h2>
      <p>Open an issue describing what you are trying to do and why, or email it. Not every request will be built.</p>
      <h2>Links</h2>
      <ul>
        <li><a href={GITHUB}>Repository</a></li>
        <li><a href={ISSUES}>Issues</a></li>
        <li><a href={RELEASES}>Releases</a></li>
        <li><a href="/privacy">Privacy Policy</a></li>
        <li><a href="/terms">Terms of Service</a></li>
        <li><a href="/license">License</a></li>
      </ul>
    </Doc>
  );
}
