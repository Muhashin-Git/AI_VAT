import type { NextConfig } from "next";

const rawBackendUrl =
  process.env.BACKEND_URL?.trim().replace(/\/$/, "") || "http://127.0.0.1:8000";
const backendUrl = /^https?:\/\//i.test(rawBackendUrl)
  ? rawBackendUrl
  : `https://${rawBackendUrl}`;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
