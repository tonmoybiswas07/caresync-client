import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const containerSizes = {
  narrow: "max-w-3xl",
  default: "max-w-6xl",
  wide: "max-w-7xl",
  full: "max-w-none",
} as const;

export type ResponsiveContainerSize = keyof typeof containerSizes;

export interface ResponsiveContainerProps extends ComponentProps<"div"> {
  size?: ResponsiveContainerSize;
}

/**
 * Responsive page container: fluid width, centered, with mobile-first gutters
 * (16px on phones, 24px on tablets, 32px on desktop).
 */
export function ResponsiveContainer({
  className,
  size = "default",
  ...props
}: ResponsiveContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-4 sm:px-6 lg:px-8", containerSizes[size], className)}
      {...props}
    />
  );
}
