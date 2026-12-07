import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const config: NextConfig = {
  // Static export: served from GitHub Pages or Vercel with no server.
  output: "export",
  basePath,
  ...(basePath ? { assetPrefix: basePath } : {}),
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@tillcredit/sdk"],
  reactStrictMode: true,
};

export default config;
