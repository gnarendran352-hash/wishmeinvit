import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: false,
  images: { unoptimized: true }, // Keeping unoptimized images if using Firebase Storage directly, etc.
};

export default nextConfig;
