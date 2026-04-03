import type { NextConfig } from "next";

// If COOLIFY_URL exists, it means we are building on the VPS.
// If it doesn't exist, it means you are building locally.
const isCoolifyBuild = process.env.COOLIFY_URL ? true : false;

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: isCoolifyBuild,
  },
  typescript: {
    ignoreBuildErrors: isCoolifyBuild,
  },
  productionBrowserSourceMaps: false,
};

export default nextConfig;