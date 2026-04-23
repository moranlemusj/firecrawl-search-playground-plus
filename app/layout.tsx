import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CommunityBanner } from "@/components/community-banner";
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
  title: "Firecrawl Search Relevance Lab",
  description:
    "Community demo companion to Firecrawl's /search playground: per-result relevance scores, Cohere rerank A/B, and a semantic query cache.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CommunityBanner />
        {children}
      </body>
    </html>
  );
}
