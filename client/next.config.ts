import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "www.vedrit.in" }], destination: "https://vedrit.in/:path*", permanent: true }];
  },
};

export default nextConfig;
