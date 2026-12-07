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

export const enquiryPhotoTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export const maxEnquiryPhotos = 5;
export const maxEnquiryPhotoBytes = 4 * 1024 * 1024;
// The backend caps each multipart text field at 4096 bytes, which multi-byte notes can reach before 2000 characters.
const maxFieldBytes = 4096;

export type EnquiryFieldError = { field: string; message: string };
export function validateEnquiry(data: FormData, photos: File[], now = new Date()): EnquiryFieldError[] {
  const value = (name: string) => String(data.get(name) ?? "").trim();
  const errors: EnquiryFieldError[] = [];
  const modelName = value("modelName");
  if (!modelName || !/[\p{L}\p{N}]/u.test(modelName) || modelName.length > 100) {
    errors.push({ field: "modelName", message: "Enter your motorcycle model (up to 100 characters)." });
  }
  const year = value("year");
  const maxYear = now.getUTCFullYear() + 1;
  if (!/^\d{4}$/.test(year) || Number(year) < 1950 || Number(year) > maxYear) {
    errors.push({ field: "year", message: `Enter a four-digit year from 1950 to ${maxYear}.` });
  }
  const part = value("part");
  if (!part || part.length > 120) errors.push({ field: "part", message: "Describe the part you need (up to 120 characters)." });
  const finish = value("finish");
  if (!["gloss_twill", "matte_twill", "forged_gloss", "forged_matte", "other"].includes(finish)) {
    errors.push({ field: "finish", message: "Choose a finish." });
  }
  const finishNote = value("finishNote");
  if (finish === "other" && (!finishNote || finishNote.length > 200)) {
    errors.push({ field: "finishNote", message: "Describe the finish you want (up to 200 characters)." });
  }
  const notes = value("notes");
  if (notes.length > 2000 || new TextEncoder().encode(notes).length > maxFieldBytes) {
    errors.push({ field: "notes", message: "Shorten your notes to 2000 characters or fewer." });
  }
  if (photos.length > maxEnquiryPhotos) errors.push({ field: "photos", message: `Attach at most ${maxEnquiryPhotos} photos.` });
  photos.forEach((photo, index) => {
    if (!enquiryPhotoTypes.some((type) => type === photo.type) || photo.size > maxEnquiryPhotoBytes) {
      errors.push({ field: "photos", message: `Photo ${index + 1} must be a JPEG, PNG or WebP image, 4 MiB or smaller.` });
    }
  });
  return errors;
}
