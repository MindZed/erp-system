import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Disables ESLint during build to save memory
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Disables TypeScript checking during build to save memory
    ignoreBuildErrors: true,
  },
  // Disables source maps to reduce memory consumption
  productionBrowserSourceMaps: false,
};

export default nextConfig;