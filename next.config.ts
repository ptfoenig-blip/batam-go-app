import type { NextConfig } from "next";

// CABUCI V13.1
// Secure Photo Upload Runtime Fix

const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp"],

  outputFileTracingIncludes: {
    "/api/cabuci-photo-upload": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@img/sharp-linux-x64/node_modules/**/*",
      "./node_modules/sharp/node_modules/**/*",
    ],
  },
};

export default nextConfig;
