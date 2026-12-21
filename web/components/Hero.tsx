import { DownloadButton } from "./DownloadButton";
import { AppPreview } from "./AppPreview";

export function Hero() {
  return (
    <section id="top" className="wrap pt-16 md:pt-24">
      <div className="grid items-end gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <h1 className="display text-[clamp(56px,10vw,128px)]">
          Write on X.
          <br />
          <em className="text-ember">Skip</em> the scroll.
        </h1>
        <div className="max-w-md lg:pb-3">
          <p className="text-lg leading-relaxed text-muted">
            The real X composer on a quiet desk, with drafts and threads that stay on your computer.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <DownloadButton />
            <a href="#showcase" className="btn btn-line">Try it here first</a>
          </div>
          <p className="kicker mt-6 text-muted">Free · No account · No tracking</p>
        </div>
      </div>
      <AppPreview />
    </section>
  );
}
