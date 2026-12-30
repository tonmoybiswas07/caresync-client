import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Cache Components + Partial Prefetching (Next.js 16 defaults for new apps).
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Suggested `/…/dashboard` URLs redirect to the canonical workspace roots
   * (`/patient`, `/operator`, `/admin`) used by `ROLE_META[*].homePath` and the
   * dashboard navigation. The roots themselves are protected by `RoleGuard`.
   */
  async redirects() {
    return [
      { source: "/patient/dashboard", destination: "/patient", permanent: false },
      { source: "/operator/dashboard", destination: "/operator", permanent: false },
      { source: "/admin/dashboard", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
