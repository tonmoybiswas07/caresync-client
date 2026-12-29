import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DesignSystemPreview } from "./_components/design-system-preview";

export const metadata: Metadata = {
  title: "Design system preview",
  description:
    "Development-only preview of the CareSync design tokens, shared components, healthcare components, and form foundation.",
  robots: { index: false, follow: false },
};

/**
 * Development-only component preview. Production builds call `notFound()` so
 * the playground is never exposed to end users.
 */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DesignSystemPreview />;
}
