import { Features } from "@/components/Features";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Install } from "@/components/Install";
import { Privacy } from "@/components/Privacy";
import { Showcase } from "@/components/Showcase";

export default function Page() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Features />
        <Showcase />
        <Privacy />
        <Install />
      </main>
      <Footer />
    </>
  );
}
