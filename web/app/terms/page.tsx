import type { Metadata } from "next";
import { Doc } from "@/components/Doc";
import { EMAIL, GITHUB } from "@/lib/links";

export const metadata: Metadata = { title: "Terms of Service · Write Only for X" };

export default function Terms() {
  return (
    <Doc title="Terms of Service" updated="21 December 2026">
      <h2>Acceptance</h2>
      <p>By installing or using Write Only for X, you agree to these terms. If you do not agree, do not use it.</p>
      <h2>The product</h2>
      <p>Write Only for X is a free, independently maintained browser extension (shown in Chrome as “X Writing Studio”). It hides distractions on X and adds local drafting tools around X’s own composer. It does not publish on your behalf.</p>
      <h2>Permitted use</h2>
      <p>You may use it for any lawful purpose. Do not use it to break the law, infringe others’ rights or violate X’s rules.</p>
      <h2>Your responsibilities</h2>
      <p>You are responsible for your X account and everything you publish. Keep backups of writing you care about: it is stored only in your browser.</p>
      <h2>Relationship with X and Twitter</h2>
      <p>This project is not affiliated with, endorsed by or sponsored by X Corp. “X”, “Twitter” and related marks belong to their respective owners. You must follow X’s own terms; X decides what its service allows, including the use of extensions.</p>
      <h2>Third-party services</h2>
      <p>X, GitHub, Chrome and this website’s host are provided by others under their own terms. We are not responsible for them.</p>
      <h2>Intellectual property</h2>
      <p>Your writing remains yours. The project’s source code belongs to its copyright holders. Illustrations and other third-party material remain the property of their respective creators.</p>
      <h2>Open-source licensing</h2>
      <p>The source code is released under the MIT License. See <a href="/license">License</a>. Nothing in these terms limits the rights that licence gives you.</p>
      <h2>Availability and changes</h2>
      <p>Features may change or be removed, and development may stop. Changes to X’s interface can break some or all of the extension. Uninterrupted or error-free operation is not promised.</p>
      <h2>Disclaimer of warranties</h2>
      <p>The extension is provided “as is” and “as available”, without warranties of any kind, express or implied, to the extent the law allows.</p>
      <h2>Limitation of liability</h2>
      <p>To the extent the law allows, the developer is not liable for indirect or consequential loss, or for loss of data, drafts, content, revenue or account access arising from use of the extension. Nothing here excludes liability that cannot be excluded by law, or your statutory consumer rights.</p>
      <h2>Termination</h2>
      <p>You can stop at any time by removing the extension. Your right to use this website may be restricted if you abuse it.</p>
      <h2>Changes to these terms</h2>
      <p>Updated terms will be posted here with a new date. Continuing to use the extension means you accept them.</p>
      <h2>Governing law</h2>
      <p>These terms do not select a particular country’s law or court. The law that applies is determined by the usual legal rules, including any mandatory protections where you live.</p>
      <h2>Contact</h2>
      <p><a href={`mailto:${EMAIL}`}>{EMAIL}</a>, or the <a href={GITHUB}>repository</a>. See also the <a href="/privacy">Privacy Policy</a>.</p>
    </Doc>
  );
}
