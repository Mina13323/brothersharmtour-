import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [390, 640, 768, 1024, 1280, 1440, 1920, 2560],
    imageSizes: [96, 160, 256, 384, 512],
  },
  /**
   * The dev server is viewed through a proxied sandbox host, not localhost,
   * so /_next/* requests are cross-origin. Next warns about this today and
   * will block it in a future major version.
   */
  allowedDevOrigins: ["*.e2b.app"],
  /** One canonical host: www duplicates were being crawled as separate pages. */
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.brothersharmtour.com" }],
        destination: "https://brothersharmtour.com/:path*",
        permanent: true,
      },
    ];
  },
  /** Long-lived caching for build-time media; files are content-hashed or rarely replaced. */
  async headers() {
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      { source: "/icons/:path*", headers: immutable },
      { source: "/_next/static/:path*", headers: immutable },
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "@base-ui/react"],
  },
};

export default nextConfig;
