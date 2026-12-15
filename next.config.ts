import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Old share links used /?wallet= and /?to=: the tool now lives at /app.
  async redirects() {
    return [
      { source: "/", has: [{ type: "query", key: "wallet" }], destination: "/app", permanent: false },
      { source: "/", has: [{ type: "query", key: "to" }], destination: "/app", permanent: false },
    ];
  },
};

const withMDX = createMDX({ options: { remarkPlugins: ["remark-gfm"] } });

export default withMDX(nextConfig);
