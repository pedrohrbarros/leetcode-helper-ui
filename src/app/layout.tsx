import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { restore_widths_script } from "@/column-widths";
import "./globals.css";

const sans_font = Geist({ variable: "--font-sans", subsets: ["latin"] });
const mono_font = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LeetCode Helper",
  description: "Unravel LeetCode questions step by step.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script changes the style of <html> before React starts, which React would report as a mistake.
    <html
      lang="en"
      className={`${sans_font.variable} ${mono_font.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: restore_widths_script }} />
        {children}
      </body>
    </html>
  );
}
