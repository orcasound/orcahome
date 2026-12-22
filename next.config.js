const wordpressRedirects = require('./src/utils/wordpressRedirects')

/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Old WordPress orcasound.net URLs (#518).
  async redirects() {
    return wordpressRedirects
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
}
