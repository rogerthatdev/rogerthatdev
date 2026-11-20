import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The /blog archive was merged into the home page; keep old links working.
  async redirects() {
    return [{ source: "/blog", destination: "/", permanent: true }];
  },
};

export default nextConfig;
