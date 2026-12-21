import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { ViewTransition } from "react";
import "./globals.css";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/components.css";
import "@/styles/layout.css";
import "@/styles/features.css";
import "@/styles/utilities.css";
import { AnnouncementBar, SiteHeader, SiteFooter } from "@/components/site-chrome";
import { AuthProvider } from "@/components/auth-session";
import { Analytics } from "@/components/analytics";
import { CarbonSurface } from "@/components/carbon-surface";
import { Spotlight } from "@/components/spotlight";
import { Reveal } from "@/components/reveal";
import { BRAND_HEX } from "@/lib/theme";
import { brandImage, siteDescription, siteName, siteOrigin } from "@/lib/site";

// The only two fonts (CLAUDE.md "Design rules"). Archivo carries a width axis: condensed headings,
// expanded wordmark, normal body. Plex Mono sets prices, part numbers, specs and small labels.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-archivo" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-plex-mono" });

export const viewport: Viewport = { viewportFit: "cover", themeColor: BRAND_HEX.carbon, colorScheme: "dark" };

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "Manly Motorrad | Carbon parts catalog", template: `%s | ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  icons: { icon: brandImage.url, apple: brandImage.url },
  openGraph: {
    type: "website", siteName, locale: "en_IN", title: "Manly Motorrad | Carbon parts catalog", description: siteDescription,
    images: [{ url: brandImage.url, alt: brandImage.alt }],
  },
  twitter: { card: "summary", title: "Manly Motorrad | Carbon parts catalog", description: siteDescription, images: [brandImage.url] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${archivo.variable} ${plexMono.variable}`} data-scroll-behavior="smooth">
      <body>
        <Analytics />
        <CarbonSurface />
        <Spotlight />
        <Reveal />
        <AuthProvider>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <AnnouncementBar />
          <SiteHeader />
          <ViewTransition default="page-fade"><div className="site-content">{children}</div></ViewTransition>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
