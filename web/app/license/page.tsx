import type { Metadata } from "next";
import { Doc } from "@/components/Doc";
import { EMAIL, LICENSE } from "@/lib/links";

export const metadata: Metadata = { title: "License · Write Only for X" };

const TEXT = `MIT License

Copyright (c) 2026 mugenkyou

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

export default function License() {
  return (
    <Doc title="License">
      <p>The source code of Write Only for X is released under the MIT License, a short and permissive open-source licence.</p>
      <h2>What you may do</h2>
      <p>You may use, copy, modify, merge, publish, distribute, sublicense and sell copies of the software, including commercially, at no charge.</p>
      <h2>What you must do</h2>
      <p>Include the copyright notice and the permission notice in all copies or substantial portions of the software.</p>
      <h2>No warranty</h2>
      <p>The software is provided “as is”. The authors and copyright holders are not liable for claims or damages arising from it.</p>
      <h2>License text</h2>
      <pre className="mt-4 whitespace-pre-wrap border border-line bg-black p-5 font-mono text-[12.5px] leading-relaxed">{TEXT}</pre>
      <p>The same text is in the <a href={LICENSE}>repository’s LICENSE file</a>.</p>
      <h2>What the MIT License may not cover</h2>
      <ul>
        <li><strong>Illustrations and images.</strong> Do not assume the background artwork is covered. Rights in it remain with its creators, and permission to reuse it is not granted here.</li>
        <li><strong>Trademarks.</strong> “X” and “Twitter” belong to their owners.</li>
        <li><strong>Third-party code.</strong> The website uses a component from <a href="https://bencho.dev">Bencho</a> (MIT), and open-source libraries and fonts under their own licences.</li>
      </ul>
      <p>If you own material used here and want it credited or removed, email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
    </Doc>
  );
}
