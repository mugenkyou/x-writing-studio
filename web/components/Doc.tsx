import { Footer } from "./Footer";
import { Header } from "./Header";

/** Shared shell for the text pages, styled with the site's existing tokens. */
export function Doc({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="wrap py-20 md:py-28">
        <article className="max-w-2xl break-words text-muted [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-4 [&_code]:font-mono [&_code]:text-[0.9em] [&_h2]:mt-12 [&_h2]:border-t [&_h2]:border-line [&_h2]:pt-8 [&_h2]:text-xl [&_h2]:font-medium [&_h2]:text-ink [&_h3]:mt-6 [&_h3]:font-medium [&_h3]:text-ink [&_li]:mt-2 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-4 [&_p]:leading-relaxed [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5">
          <h1 className="display text-4xl text-ink md:text-6xl">{title}</h1>
          {updated && <p className="kicker">Last updated {updated}</p>}
          {children}
        </article>
      </main>
      <Footer />
    </>
  );
}
