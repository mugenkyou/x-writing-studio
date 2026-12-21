const FEATURES = [
  ["Quieter workspace", "Timeline, trends and feed chrome step back. Publishing, attachments, polls and replies stay with X.", "Dark and light · Sans, serif, mono"],
  ["Focus mode", "One persistent switch across the toolbar icon, the sidebar and the keyboard. Off means normal X, restored.", "Alt + Shift + F"],
  ["Native composer", "You type into X’s own input, with weighted character counts, word counts and autosave beside it.", "URLs count as 23"],
  ["Local drafts", "Rename, duplicate, search, export as TXT or Markdown, and restore into the composer.", "Ctrl/Cmd + Shift + S"],
  ["Thread drafts", "Build connected posts, reorder them, check each limit, then send them into X one at a time.", "Nothing auto-publishes"],
  ["Post history", "Import your X archive as local JSON, or collect posts as you visit your profile. Published, observed and archived stay labelled.", "No background sync"],
  ["Custom backgrounds", "Still illustrations, charcoal or warm paper. Adjust editor width, spacing and sidebar.", "Still, never animated"],
];

export function Features() {
  return (
    <section id="product" className="wrap py-28 md:py-40">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <div className="self-start lg:sticky lg:top-28">
          <h2 className="display text-5xl md:text-7xl">Less on screen. More on the page.</h2>
          <p className="mt-6 max-w-sm leading-relaxed text-muted">
            It does not replace X or build a second app on top of it. It changes the room you write in.
          </p>
        </div>
        <ol className="border-t border-ink">
          {FEATURES.map(([title, body, note], i) => (
            <li key={title} className="group grid gap-x-6 gap-y-2 border-b border-line py-8 sm:grid-cols-[3rem_1fr]">
              <span className="font-mono text-xs leading-7 text-muted transition-colors group-hover:text-ember">0{i + 1}</span>
              <div className="transition-transform duration-300 group-hover:translate-x-2">
                <h3 className="font-serif text-3xl">{title}</h3>
                <p className="mt-2 max-w-lg leading-relaxed text-muted">{body}</p>
                <p className="kicker mt-4 text-muted">{note}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
