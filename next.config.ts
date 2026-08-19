import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath:
    process.env.GITHUB_PAGES === "true" ? "/candaceos-demo" : undefined,
};

export default nextConfig;
