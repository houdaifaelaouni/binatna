import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/seo/security-headers";

// Public Supabase project values (shipped to every browser anyway). Vercel env vars
// win when set; these defaults let Preview/Production build before they are added.
const PUBLIC_SUPABASE_URL = "https://npuznsfkdnlyykbyynbu.supabase.co";
const PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_yOtvR_4S6rrWOvi6NS67Iw_h4jCsH2b";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || PUBLIC_SUPABASE_URL;
const supabaseHost = new URL(supabaseUrl);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || PUBLIC_SUPABASE_ANON_KEY,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // src/proxy.ts removes trailing slashes and maps legacy URLs in one 301 hop.
  skipTrailingSlashRedirect: true,
  experimental: {
    // Media library uploads (FR-87): images up to 10 MB go through a server action.
    serverActions: { bodySizeLimit: "11mb" },
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({
          supabaseUrl,
          production: process.env.VERCEL_ENV === "production",
          preview: process.env.VERCEL_ENV === "preview",
        }),
      },
      {
        // The driver's boarding scanner needs the phone camera (last rule wins).
        source: "/conductor/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value:
              "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Supabase Storage (media bucket).
      ...(supabaseHost
        ? [
            {
              protocol: supabaseHost.protocol.replace(":", "") as "http" | "https",
              hostname: supabaseHost.hostname,
              port: supabaseHost.port,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
      // Trip photos imported from Tripcelona still live in its Supabase Storage.
      {
        protocol: "https",
        hostname: "urfxkhyelrwpjpvpsovy.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      // TEMPORARY: legacy WordPress images until the Sprint 7 media pipeline.
      { protocol: "https", hostname: "tripcelona.com", pathname: "/wp-content/uploads/**" },
    ],
    // Local Supabase runs on 127.0.0.1, which the optimizer blocks by default.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production" || process.env.CI === "true",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
