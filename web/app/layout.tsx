import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MotionConfig } from "@/components/MotionConfig";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--f-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--f-mono" });

export const metadata: Metadata = {
  verification: { google: "-ZYQIfhcyFhIuwk58sLLSZOXB2dqbsP72PPqdUNB0Ro" },
  title: "Write Only for X: write on X, skip the scroll",
  description: "A black, quiet writing desk on top of X. Real composer, local drafts and threads, no account, no tracking.",
};

export const viewport: Viewport = { themeColor: "#0a0a0a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <MotionConfig>{children}</MotionConfig>
      </body>
    </html>
  );
}
