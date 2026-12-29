import type { NextConfig } from "next";

// Check if we are building inside GitHub Actions
const isCIBuild = process.env.GITHUB_ACTIONS ? true : false;

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: isCIBuild, // Keeps skipping linting to speed up your CI
  },
  typescript: {
    ignoreBuildErrors: isCIBuild,  // Keeps skipping TS errors in CI
  },
  productionBrowserSourceMaps: false,
  output: "standalone", // CRITICAL: This is required for Docker deployments
  serverExternalPackages: ["@whiskeysockets/baileys", "ws", "qrcode", "pdfkit", "@aws-sdk/client-s3"],
  outputFileTracingIncludes: { "/api/billing/*/pdf": ["./node_modules/@expo-google-fonts/inter/**/*.ttf", "./node_modules/pdfkit/js/data/*"] },
  experimental: {
    optimizePackageImports: [
      "@heroui/react",
      "framer-motion",
      "echarts",
      "@hello-pangea/dnd",
      "react-hot-toast",
    ],
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      html2canvas: "html2canvas-pro",
    };
    return config;
  },
};

export default nextConfig;
