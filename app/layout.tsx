import type { Metadata } from "next";
import { Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import { BlogShell } from "@/components/blog-shell";
import { getSerializedPostMetas } from "@/lib/posts";
import "./globals.css";

const sans = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "rogerthat.dev",
  description:
    "Developer Relations Engineer for Firebase and Google Cloud",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const posts = await getSerializedPostMetas();

  return (
    <html lang="en">
      <body className={`${sans.variable} ${mono.variable} antialiased`}>
        <BlogShell posts={posts}>{children}</BlogShell>
      </body>
    </html>
  );
}
