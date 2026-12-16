import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  // The /blog archive was merged into the home page; keep old links working.
  async redirects() {
    return [{ source: "/blog", destination: "/", permanent: true }];
  },
};

const withMDX = createMDX({
  options: {
    remarkPlugins: [
      ["remark-frontmatter", ["yaml", "toml"]],
      "remark-gfm",
    ],
  },
});

export default withMDX(nextConfig);
