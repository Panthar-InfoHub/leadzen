import type { Metadata } from "next";
import { Inter, Inter_Tight } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { SITE } from "@/lib/site-data";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

const title = "LeadZen — A calmer way to find your next right step";
const description =
  "Explore essential services, compare your options, and move forward with confidence. Health & life, auto & home, home services, finance, legal help, Medicare, and travel.";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title,
  description,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title,
    description,
    url: "/",
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${interTight.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster theme="light" position="top-center" richColors={false} />
      </body>
    </html>
  );
}
