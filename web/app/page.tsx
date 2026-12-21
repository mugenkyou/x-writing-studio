import { Desk } from "@/components/Desk";
import { Features } from "@/components/Features";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Install } from "@/components/Install";
import { Privacy } from "@/components/Privacy";

export default function Page() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Features />
        <Desk />
        <Privacy />
        <Install />
      </main>
      <Footer />
    </>
  );
}
