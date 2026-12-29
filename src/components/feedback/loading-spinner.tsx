import { LoaderCircle } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const spinnerSizes = {
  sm: "size-4",
  md: "size-5",
  lg: "size-8",
} as const;

export interface LoadingSpinnerProps extends Omit<ComponentProps<typeof LoaderCircle>, "aria-hidden"> {
  /**
   * Accessible label announced to assistive technology. Pass an empty string
   * when a visible label or surrounding control already describes the state.
   */
  label?: string;
  size?: keyof typeof spinnerSizes;
}

/** Reusable loading spinner with an optional screen-reader status. */
function LoadingSpinner({
  className,
  label = "Loading",
  size = "md",
  ...props
}: LoadingSpinnerProps) {
  return (
    <>
      <LoaderCircle
        aria-hidden="true"
        focusable="false"
        className={cn("shrink-0 animate-spin text-primary", spinnerSizes[size], className)}
        {...props}
      />
      {label ? (
        <span role="status" className="sr-only">
          {label}
        </span>
      ) : null}
    </>
  );
}

export { LoadingSpinner };
