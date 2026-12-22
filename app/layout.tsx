import { Geist, Plus_Jakarta_Sans } from "next/font/google";
import type { Metadata } from "next";
import "./globals.css";

const headingFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  // Upright bold for the language name in the title switch.
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-plus-jakarta-sans",
});

// Variable font: Master UI uses weights 350 (body) and 460 (controls).
const bodyFont = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist",
});

export const metadata: Metadata = {
  title: "French Aloud",
  description: "Listen to French phrases with natural-sounding voices.",
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="en" className={`${headingFont.variable} ${bodyFont.variable}`}>
      <body>{children}</body>
    </html>
  );
};

export default RootLayout;
