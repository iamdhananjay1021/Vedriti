import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { Tracker } from "../components/Tracking";
import { SITE_URL } from "../lib/api";
import { OG_IMAGE } from "../lib/seo";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const TITLE = "Online Puja Booking, Pandit Ji in Lucknow & Kundli | VedRit";
const DESCRIPTION =
  "Book Satyanarayan, Griha Pravesh, Rudrabhishek and Ganesh puja with Pandit Ji online or in Lucknow. Kundli reading, puja kits and rudraksha on VedRit.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s | VedRit" },
  description: DESCRIPTION,
  applicationName: "VedRit",
  category: "lifestyle",
  keywords: ["online puja booking", "pandit ji in Lucknow", "book pandit online", "satyanarayan katha", "griha pravesh puja", "rudrabhishek", "ganesh puja", "janam kundli", "kundli milan", "puja samagri", "rudraksha", "पूजा बुकिंग", "पंडित जी"],
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: { type: "website", siteName: "VedRit", locale: "en_IN", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE.url] },
  appLinks: { android: { package: "in.vedrit.app", app_name: "VedRit" }, web: { url: SITE_URL, should_fallback: true } },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" className={`${geistSans.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <SiteFooter />
        <Tracker />
      </body>
    </html>
  );
}
