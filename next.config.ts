import type { NextConfig } from "next";

// CABUCI V13.1
// Secure Photo Upload Runtime Fix

const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp", "ffmpeg-static"],

  outputFileTracingIncludes: {
    "/api/cabuci-photo-upload": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@img/sharp-linux-x64/node_modules/**/*",
      "./node_modules/sharp/node_modules/**/*",
    ],
    "/api/cabuci-profile": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@img/sharp-linux-x64/node_modules/**/*",
      "./node_modules/sharp/node_modules/**/*",
    ],
    "/api/cabuci-chat-photo": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@img/sharp-linux-x64/node_modules/**/*",
      "./node_modules/sharp/node_modules/**/*",
    ],
    "/api/cabuci-chat-voice": ["./node_modules/ffmpeg-static/ffmpeg"],
    // CABUCI_PRIVATE_DRAFT_THUMB_V133
    "/api/cabuci-seller-draft": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@img/sharp-linux-x64/node_modules/**/*",
      "./node_modules/sharp/node_modules/**/*",
    ],
    // CABUCI_LIVE_THUMBS_V133: reuse existing Sharp native file trace.
    "/api/cabuci-marketplace-photo": [
      "./node_modules/sharp/**/*",
      "./node_modules/@img/sharp-linux-x64/**/*",
      "./node_modules/@img/sharp-libvips-linux-x64/**/*",
      "./node_modules/@img/sharp-linux-x64/node_modules/**/*",
      "./node_modules/sharp/node_modules/**/*",
    ],
  },
};

export default nextConfig;
