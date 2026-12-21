import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { GoogleTagManager } from '@next/third-parties/google';
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SiteChrome from "@/components/providers/SiteChrome";
import { SITE_OPEN_GRAPH, SITE_URL } from "@/lib/seo";
import "../globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  // Canonicals are set per page, not here — see lib/seo.ts.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "DPI | Discovering Landmarks, Delivering Trust",
    template: "%s | DPI",
  },
  description:
    "DPI (Divya Padma Infosystem LLP) is a real estate channel partner helping you discover and secure landmark residential projects across Greater Noida, Ghaziabad, Aligarh, and Uttarakhand, backed by transparency and trust.",
  openGraph: SITE_OPEN_GRAPH,
  twitter: {
    card: "summary",
    title: SITE_OPEN_GRAPH.title,
    images: SITE_OPEN_GRAPH.images,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable} h-full antialiased`}>
      <GoogleTagManager gtmId="GTM-5HK9F9JX" />
      <body className="min-h-full flex flex-col bg-cream text-charcoal">
        <Navbar />
        <main className="flex-1">
          <SiteChrome>{children}</SiteChrome>
        </main>
        <Footer />
      </body>
    </html>
  );
}
