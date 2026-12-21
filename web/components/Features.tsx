const FEATURES = [
  ["Quiet workspace", "Timeline, trends and feed chrome are gone. Publishing, media, polls and replies stay with X."],
  ["Focus mode", "One switch in the toolbar, the sidebar or Alt + Shift + F. Off gives you normal X."],
  ["Native composer", "You type into X’s own box, with a weighted character count, word count and autosave."],
  ["Local drafts", "Search, rename, duplicate, restore and export as TXT or Markdown."],
  ["Threads", "Build, reorder and check each post, then send them into X one at a time."],
  ["Editorial profile", "Your own profile rendered as a calm writing archive — real X data, native actions, no Who to follow."],
  ["Writing dashboard", "Local draft stats, a 14-day activity chart distinguishing drafts from confirmed publishes, and recent edits."],
  ["Post history", "Verified posts from your own profile or X archive, sorted newest-first. Reposts, replies and quotes by others stay out."],
  ["Backgrounds", "Twelve still illustrations, plain black or warm paper."],
];

export function Features() {
  return (
    <section id="product" className="wrap py-28 md:py-40">
      <h2 className="display max-w-[16ch] text-4xl md:text-6xl">Everything you need to write. Nothing to scroll.</h2>
      <dl className="mt-16 border-t border-line">
        {FEATURES.map(([title, body]) => (
          <div key={title} className="group grid gap-2 border-b border-line py-6 md:grid-cols-2 md:gap-10">
            <dt className="text-xl font-medium transition-transform duration-300 group-hover:translate-x-2">{title}</dt>
            <dd className="max-w-lg text-muted transition-colors group-hover:text-ink">{body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
