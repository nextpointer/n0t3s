import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["jotai"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Cache prefetched route segments longer for faster first/repeat navigation.
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
};

export default nextConfig;
