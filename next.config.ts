import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["jotai"],
  cacheComponents: true,
  partialPrefetching: true,
  // Hide the floating Next.js dev indicator (it showed up in demo recordings).
  devIndicators: false,
  experimental: {
    // Cache prefetched route segments longer for faster first/repeat navigation.
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
};
module.exports = {
  allowedDevOrigins: ['192.168.31.10'],
}
export default nextConfig;
