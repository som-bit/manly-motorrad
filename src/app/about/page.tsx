import type { Metadata } from "next";
import { siteContent } from "@/data/site-content";
import { readSiteContent } from "@/lib/api/site-content-server";

export const metadata: Metadata = { title: "About", description: "Who makes Manly Motorrad carbon fibre parts, and how.", alternates: { canonical: "/about" } };

/** The owner's about text, or the storefront's own words when none is set. */
export default async function AboutPage() {
  const text = (await readSiteContent())?.about.text
    ?? [siteContent.hero.intro, siteContent.material.line, siteContent.footer.tagline].join("\n\n");
  const paragraphs = text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  return <main id="main-content" className="shopping-page" tabIndex={-1}>
    <header className="shopping-heading"><p className="eyebrow">Manly Motorrad</p><h1>About</h1></header>
    <div className="policy-body">{paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
  </main>;
}
