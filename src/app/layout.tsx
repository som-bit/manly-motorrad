import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { AuthProvider } from "@/components/auth-session";

export const metadata: Metadata = {
  title: "Manly Motorrad | Carbon parts catalog",
  description: "Explore Manly Motorrad motorcycle parts, listed motorcycle models and creator-credited product photography. Confirm fitment before ordering.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="dark"><body><AuthProvider><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader />{children}<SiteFooter /></AuthProvider></body></html>;
}
