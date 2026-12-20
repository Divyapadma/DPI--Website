import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // All project/blog/hero images are hosted on ImageKit and stored as
    // full URLs in Supabase — ImageKit does its own resizing/format
    // negotiation via `?tr=` params, so we hand off to it directly
    // instead of Next's built-in optimizer. See lib/imagekit-loader.ts.
    loader: "custom",
    loaderFile: "./lib/imagekit-loader.ts",
    // 40: phone hero image (components/home/Hero.tsx); 75: everything else.
    qualities: [40, 75],
  },
  // Old site URLs.
  async redirects() {
    return [
      { source: "/agency/divya-padma-infosystem", destination: "/about", permanent: true },
      // "infosytem" typo is intentional: it matches the old site's URL.
      { source: "/agent/divya-padma-infosytem", destination: "/about", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/get-started", destination: "/contact", permanent: true },
      { source: "/property-type/laresidentia", destination: "/projects/la-residentia", permanent: true },
      { source: "/category/business", destination: "/blog", permanent: true },
      { source: "/tag/:path*", destination: "/projects", permanent: true },
      { source: "/properties", destination: "/projects", permanent: true },
      { source: "/speak-to-an-expert", destination: "/contact", permanent: true },
      { source: "/15-best-blogs-to-follow-about-real-estate", destination: "/blog", permanent: true },
    ];
  },
};

export default nextConfig;
