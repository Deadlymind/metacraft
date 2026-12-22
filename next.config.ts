import type { NextConfig } from "next";

/** Everything runs in the browser, so the site is exported as plain files into `out/`. */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
