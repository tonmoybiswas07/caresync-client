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
   * The patient workspace root (`/patient`) redirects to the implemented
   * patient dashboard (`/patient/dashboard`). The operator and admin
   * `/…/dashboard` aliases redirect to their canonical roots (`/operator`,
   * `/admin`) used by `ROLE_META[*].homePath` and the dashboard navigation.
   * Every destination is protected by `RoleGuard`.
   */
  async redirects() {
    return [
      { source: "/patient", destination: "/patient/dashboard", permanent: false },
      { source: "/operator/dashboard", destination: "/operator", permanent: false },
      { source: "/admin/dashboard", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
