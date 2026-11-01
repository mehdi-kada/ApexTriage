import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ApexTriage — Industrial Maintenance Mixed-Chaining Expert System",
  description:
    "Declarative Mixed-Chaining Expert System & Visual Reasoning Workbench applied to Industrial Maintenance Triage (TP 3).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased h-screen w-screen overflow-hidden bg-canvas text-primary selection:bg-zinc-800 selection:text-zinc-100`}
      >
        {children}
      </body>
    </html>
  );
}
