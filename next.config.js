/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep concurrent API and preview instances from overwriting build output.
  distDir: process.env.CATALOG_DIST_DIR || (process.env.CATALOG_MODE === 'api' ? '.next-api' : '.next'),
}

module.exports = nextConfig
