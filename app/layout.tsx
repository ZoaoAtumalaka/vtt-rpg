import type { Metadata } from "next";
import { Fira_Code } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";
import "./vtt-background.css";

const firaCode = Fira_Code({
  subsets: ["latin"],
  variable: "--font-fira-code",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VTTETAS",
    template: "%s · VTTETAS",
  },
  description: "Uma mesa virtual para organizar campanhas e fichas de RPG.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${firaCode.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        {children}
      </body>
    </html>
  );
}