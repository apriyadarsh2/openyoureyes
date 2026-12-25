import type { NextConfig } from "next";

// The whole site is static: every page and every number is generated at build time.
const nextConfig: NextConfig = { output: "export", trailingSlash: true, images: { unoptimized: true } };

export default nextConfig;
