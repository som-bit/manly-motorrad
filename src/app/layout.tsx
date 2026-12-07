import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { ViewTransition, type CSSProperties } from "react";
import "./globals.css";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/components.css";
import "@/styles/layout.css";
import "@/styles/features.css";
import "@/styles/utilities.css";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { AuthProvider } from "@/components/auth-session";
import { CarbonSurface } from "@/components/carbon-surface";
import { Spotlight } from "@/components/spotlight";
import { Reveal } from "@/components/reveal";
import { THEME_COLORS } from "@/lib/theme";

const themeStyle = {
  "--theme-primary": THEME_COLORS.primary,
  "--theme-secondary": THEME_COLORS.secondary,
  "--theme-accent": THEME_COLORS.accent,
  "--theme-canvas": THEME_COLORS.canvas,
  "--theme-elevated": THEME_COLORS.surfaceElevated,
  "--theme-text": THEME_COLORS.textPrimary,
  "--theme-muted": THEME_COLORS.textMuted,
  "--theme-border": THEME_COLORS.borderSubtle,
  "--theme-accent-hover": THEME_COLORS.accentHover,
  "--theme-panel-deep": THEME_COLORS.panelDeep,
  "--theme-racing-green": THEME_COLORS.racingGreen,
  "--theme-ink": THEME_COLORS.ink,
  "--theme-border-strong": THEME_COLORS.borderStrong,
} as CSSProperties;

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["600", "700"], style: ["normal", "italic"], display: "swap", variable: "--font-playfair" });

export const viewport: Viewport = { viewportFit: "cover", themeColor: THEME_COLORS.canvas, colorScheme: "dark" };

export const metadata: Metadata = {
  title: "Manly Motorrad | Carbon parts catalog",
  description: "Explore Manly Motorrad motorcycle parts, listed motorcycle models and creator-credited product photography. Confirm fitment before ordering.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${playfair.variable}`} data-scroll-behavior="smooth" style={themeStyle}>
      <body>
        <CarbonSurface />
        <Spotlight />
        <Reveal />
        <AuthProvider>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <SiteHeader />
          <ViewTransition default="page-fade"><div className="site-content">{children}</div></ViewTransition>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
