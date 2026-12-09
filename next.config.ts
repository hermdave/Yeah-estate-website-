import type { NextConfig } from "next";

// Only needed when the built site is served from a sub-path (e.g.
// https://host/<repo>/) rather than a domain root. Empty for local use.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
};

export default nextConfig;
