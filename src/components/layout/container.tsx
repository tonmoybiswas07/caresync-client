import { cn } from "@/lib/utils";

const containerSizes = {
  narrow: "max-w-3xl",
  default: "max-w-6xl",
  wide: "max-w-7xl",
} as const;

export type ContainerSize = keyof typeof containerSizes;

export interface ContainerProps extends React.ComponentProps<"div"> {
  size?: ContainerSize;
}

/**
 * Responsive page container: fluid width, centered, with mobile-first gutters.
 */
export function Container({ className, size = "default", ...props }: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full px-5 sm:px-6 lg:px-8", containerSizes[size], className)}
      {...props}
    />
  );
}
