import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { MotionConfig } from "@/components/MotionConfig";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--f-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--f-mono" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--f-serif" });

export const metadata: Metadata = {
  title: "Write Only for X: write on X, skip the scroll",
  description: "A distraction-free writing desk on top of X. Real composer, local drafts and threads, no account, no tracking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body>
        <MotionConfig>{children}</MotionConfig>
      </body>
    </html>
  );
}
