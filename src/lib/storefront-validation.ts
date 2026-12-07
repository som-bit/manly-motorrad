export const productSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const addressIdPattern = /^[a-f0-9]{24}$/i;
export function isOrderId(value: unknown): value is string {
  return typeof value === "string" && value.length === 24 && addressIdPattern.test(value);
}
export const indianMobilePattern = "(?:\\+91)?[6-9][0-9]{9}";
export const indianMobileHelp = "Enter a 10-digit mobile number starting with 6–9, with or without +91.";
export const pincodePattern = "[1-9][0-9]{5}";

export function instagramPostUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // Check the original path before URL parsing can normalize unsupported input.
  const post = /^https:\/\/(?:www\.)?instagram\.com(\/[^?#]*)(?:[?#].*)?$/i.exec(value);
  if (!post || /[\s\\\p{Cc}]/u.test(value) || !/^\/(?:p|reel)\/[A-Za-z0-9_-]+\/?$/.test(post[1])) return null;
  try {
    return new URL(value).href;
  } catch {
    return null;
  }
}

export function instagramPermalink(value: unknown): string | null {
  const source = instagramPostUrl(value);
  if (!source) return null;
  const pathname = new URL(source).pathname.replace(/\/$/, "");
  return "https://www.instagram.com" + pathname + "/";
}
