import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Game art shows up large, so it keeps more detail than the default 75.
    qualities: [75, 92],
    // The same host the app takes its art from. An address there never changes its picture.
    remotePatterns: [new URL("https://media.valorant-api.com/**")],
    minimumCacheTTL: 60 * 60 * 24 * 31,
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
