import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans_font = Geist({ variable: "--font-sans", subsets: ["latin"] });
const mono_font = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LeetCode Helper",
  description: "Unravel LeetCode questions step by step.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans_font.variable} ${mono_font.variable}`}>
      <body>{children}</body>
    </html>
  );
}
