// Public origin of the storefront for canonical URLs, Open Graph and the sitemap.
// Set SITE_URL in production (e.g. https://manlymotorrad.in); it is server-only.
export const siteOrigin = (process.env.SITE_URL ?? "http://localhost:3015").replace(/\/+$/, "");
export const siteName = "Manly Motorrad";
export const siteDescription = "Carbon fibre parts for the Royal Enfield Interceptor 650, Continental GT 650 and other classics. Made in India. Check fitment before you order.";
export const brandImage = { url: "/brand/manly-logo-mark.png", alt: "Manly Motorrad" };
export const noIndex = { index: false, follow: false } as const;
