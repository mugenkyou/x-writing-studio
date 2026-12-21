import { VERSION } from "@/lib/links";
import { DownloadButton } from "./DownloadButton";

export function Hero() {
  return (
    <section id="top" className="wrap pt-20 text-center md:pt-28">
      <h1 className="display mx-auto max-w-[14ch] text-[clamp(52px,9vw,112px)]">Write on X. Skip the scroll.</h1>
      <p className="mx-auto mt-6 max-w-md text-lg text-muted">The real composer on a black, quiet desk. No timeline, no trends.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <DownloadButton />
        <a href="#interface" className="btn btn-line">Try the interface</a>
      </div>
      <p className="kicker mt-5 text-muted">v{VERSION} · Free · No account · No tracking</p>
      <img
        src="/product.webp"
        width={2400}
        height={1204}
        alt="The extension on x.com: a black sidebar with drafts and posts, X's composer over an illustrated rainy street."
        className="mt-14 h-auto w-full border border-line md:mt-20"
      />
    </section>
  );
}
