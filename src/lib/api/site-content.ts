import type { FieldErrors } from "@/lib/owner-product-form";

// Owner-edited storefront wording. Public read: GET /api/site-content. Owner write: PUT /api/owner/site-content
// (the whole object). A null field means "not set": the storefront keeps its own copy. All text is plain text.
export const siteContentPath = "/api/site-content";
export const ownerSiteContentPath = "/api/owner/site-content";
export const socialNetworks = ["instagram", "youtube", "facebook"] as const;

export type SiteContentData = {
  hero: { title: string | null; subtitle: string | null };
  announcement: { enabled: boolean; text: string | null; linkUrl: string | null };
  about: { text: string | null };
  contact: { email: string | null; phone: string | null; address: string | null };
  social: Record<typeof socialNetworks[number], string | null>;
};

function object(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid site content");
  return value as Record<string, unknown>;
}
function nullableText(value: unknown, max: number) {
  if (value == null) return null;
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error("Invalid site content text");
  return value;
}

export function parseSiteContent(value: unknown): SiteContentData {
  const data = object(value);
  const hero = object(data.hero); const announcement = object(data.announcement); const about = object(data.about);
  const contact = object(data.contact); const social = object(data.social);
  if (typeof announcement.enabled !== "boolean") throw new Error("Invalid site content flag");
  return {
    hero: { title: nullableText(hero.title, 120), subtitle: nullableText(hero.subtitle, 300) },
    announcement: { enabled: announcement.enabled, text: nullableText(announcement.text, 200), linkUrl: nullableText(announcement.linkUrl, 2048) },
    about: { text: nullableText(about.text, 5000) },
    contact: { email: nullableText(contact.email, 254), phone: nullableText(contact.phone, 40), address: nullableText(contact.address, 300) },
    social: {
      instagram: nullableText(social.instagram, 2048), youtube: nullableText(social.youtube, 2048), facebook: nullableText(social.facebook, 2048),
    },
  };
}

/** Links go into href attributes: only https URLs and in-site paths are ever used. */
export function safeLink(value: string | null) {
  if (!value) return null;
  if (/^\/(?!\/)[^\s]*$/.test(value)) return { href: value, external: false };
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? { href: url.href, external: true } : null;
  } catch {
    return null;
  }
}

export type SiteContentDraft = {
  heroTitle: string; heroSubtitle: string; announcementOn: boolean; announcementText: string; announcementLink: string;
  aboutText: string; email: string; phone: string; address: string; instagram: string; youtube: string; facebook: string;
};
export function contentToDraft(content: SiteContentData): SiteContentDraft {
  return {
    heroTitle: content.hero.title ?? "", heroSubtitle: content.hero.subtitle ?? "",
    announcementOn: content.announcement.enabled, announcementText: content.announcement.text ?? "", announcementLink: content.announcement.linkUrl ?? "",
    aboutText: content.about.text ?? "", email: content.contact.email ?? "", phone: content.contact.phone ?? "", address: content.contact.address ?? "",
    instagram: content.social.instagram ?? "", youtube: content.social.youtube ?? "", facebook: content.social.facebook ?? "",
  };
}

const blank = (value: string) => (value.trim() ? value.trim() : null);
const httpsUrl = /^https:\/\/[^\s]+$/;

/** The request body (empty inputs become null) and the problems to show beside inputs; ids match the form's input ids. */
export function buildSiteContentBody(draft: SiteContentDraft) {
  const errors: FieldErrors = {};
  const body: SiteContentData = {
    hero: { title: blank(draft.heroTitle), subtitle: blank(draft.heroSubtitle) },
    announcement: { enabled: draft.announcementOn, text: blank(draft.announcementText), linkUrl: blank(draft.announcementLink) },
    about: { text: blank(draft.aboutText) },
    contact: { email: blank(draft.email), phone: blank(draft.phone), address: blank(draft.address) },
    social: { instagram: blank(draft.instagram), youtube: blank(draft.youtube), facebook: blank(draft.facebook) },
  };
  const limits: [string, string | null, number, string][] = [
    ["hero-title", body.hero.title, 120, "Headline"], ["hero-subtitle", body.hero.subtitle, 300, "Subtitle"],
    ["announcement-text", body.announcement.text, 200, "Announcement"], ["about-text", body.about.text, 5000, "About text"],
    ["contact-address", body.contact.address, 300, "Address"],
  ];
  for (const [id, value, max, label] of limits) if (value && value.length > max) errors[id] = `${label} can be at most ${max} characters.`;
  if (body.announcement.enabled && !body.announcement.text) errors["announcement-text"] = "Write the announcement, or switch it off.";
  if (body.announcement.linkUrl && !safeLink(body.announcement.linkUrl)) errors["announcement-link"] = "Use an https:// link or a path such as /catalog.";
  if (body.contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.contact.email)) errors["contact-email"] = "Enter a valid email address.";
  if (body.contact.phone && !/^\+[1-9][0-9 ()-]{6,24}$/.test(body.contact.phone)) errors["contact-phone"] = "Use international format, for example +91 70477 24530.";
  for (const network of socialNetworks) {
    const url = body.social[network];
    if (url && !httpsUrl.test(url)) errors[`social-${network}`] = "Use a link starting with https://.";
  }
  return { body, errors };
}
