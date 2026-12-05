import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // Allows previewing the dev server from another device on the local network.
  allowedDevOrigins: ["192.168.1.70"],
  async redirects() {
    return [
      {
        source: "/training",
        destination: "/services/procurement-training",
        permanent: true,
      },
      {
        source: "/blog/resources",
        destination: "/resources",
        permanent: true,
      },
      {
        source: "/youtube",
        destination: "/blog",
        permanent: true,
      },
      {
        source: "/updates",
        destination: "/blog",
        permanent: true,
      },
      {
        source: "/knowledge-centre/resources",
        destination: "/resources",
        permanent: true,
      },
      {
        source: "/knowledge-centre/:slug",
        destination: "/blog/:slug",
        permanent: true,
      },
      {
        source: "/knowledge-centre",
        destination: "/blog",
        permanent: true,
      },
      {
        source: "/average-bid-calculator",
        destination: "/tools/average-bid-calculator",
        permanent: true,
      },
      {
        source: "/bid-submission-document",
        destination: "/tools/bid-submission-document",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
