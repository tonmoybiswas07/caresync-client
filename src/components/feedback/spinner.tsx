import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SpinnerProps extends React.ComponentProps<typeof LoaderCircle> {
  /**
   * Accessible label announced to assistive technology. Pass an empty string
   * when a visible label or surrounding control already describes the state.
   */
  label?: string;
}

/** Reusable loading spinner with an optional screen-reader status. */
function Spinner({ className, label = "Loading", ...props }: SpinnerProps) {
  return (
    <>
      <LoaderCircle
        aria-hidden="true"
        className={cn("size-5 animate-spin text-primary", className)}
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

export { Spinner };
