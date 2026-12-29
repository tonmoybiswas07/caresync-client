"use client";

import type { ComponentProps } from "react";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { Button } from "@/components/ui/button";

export interface SubmitButtonProps extends ComponentProps<typeof Button> {
  /** Shows a spinner, disables the button and sets `aria-busy`. */
  loading?: boolean;
  /** Label shown while `loading` is true. Defaults to "Please wait…". */
  loadingText?: string;
}

/**
 * Form submit button with built-in loading feedback. Prevents duplicate
 * submissions by disabling itself while the request is in flight.
 */
export function SubmitButton({
  loading = false,
  loadingText = "Please wait…",
  disabled,
  children,
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoadingSpinner label="" size="sm" className="text-current" /> : null}
      {loading ? loadingText : children}
    </Button>
  );
}
