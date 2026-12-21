// Optional CDN origin for product photos (for example the Cloudflare R2 public domain). The API normally serves
// photos same-origin; when it returns absolute CDN URLs, set NEXT_PUBLIC_IMAGE_ORIGIN to that origin.
const imageOrigin = (() => {
  try { return process.env.NEXT_PUBLIC_IMAGE_ORIGIN ? new URL(process.env.NEXT_PUBLIC_IMAGE_ORIGIN) : undefined } catch { return undefined }
})()

const isDev = process.env.NODE_ENV === 'development'

// Report-only for now: violations show in the browser console without blocking anything.
// Switch the key to Content-Security-Policy once checkout (Razorpay) runs clean under it.
// Razorpay Checkout loads its script from checkout.razorpay.com and opens frames on api.razorpay.com.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: https://*.razorpay.com${imageOrigin ? ' ' + imageOrigin.origin : ''}`,
  "font-src 'self'",
  "connect-src 'self' https://*.razorpay.com",
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const securityHeaders = [
  // Enforced: nothing on the site is meant to be framed (blocks clickjacking on checkout and the workshop).
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy-Report-Only', value: contentSecurityPolicy },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep concurrent API and preview instances from overwriting build output.
  distDir: process.env.CATALOG_DIST_DIR || (process.env.CATALOG_MODE === 'api' ? '.next-api' : '.next'),
  images: imageOrigin ? { remotePatterns: [{ protocol: imageOrigin.protocol.replace(':', ''), hostname: imageOrigin.hostname, ...(imageOrigin.port ? { port: imageOrigin.port } : {}) }] } : undefined,
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
}

module.exports = nextConfig
