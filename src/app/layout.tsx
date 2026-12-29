import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHelp } from "@/help/page-help";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Serrian Tide", template: "%s | Serrian Tide" },
  description: "Enter your imagination.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/evanescent.ttf" as="font" type="font/ttf" crossOrigin="anonymous" />
      </head>
      <body>
        <div className="sky" aria-hidden="true" />
        <PageHelp />
        {children}
      </body>
    </html>
  );
}
