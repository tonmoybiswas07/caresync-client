import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

/** ARIA attributes a form control should receive from `FormField`. */
export interface FormFieldControlProps {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
  "aria-required"?: true;
}

export interface FormFieldProps {
  /** Shared id linking the label, description, control and error message. */
  id: string;
  label: ReactNode;
  error?: string;
  description?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
  /**
   * The form control, or a render function that receives the wired ARIA props.
   * Prefer the render function when the control needs `aria-invalid` /
   * `aria-describedby` (all React Hook Form wrappers in `components/forms` do).
   */
  children: ReactNode | ((controlProps: FormFieldControlProps) => ReactNode);
}

/**
 * Accessible field wrapper: label, required/optional indicators, description
 * and validation message, with ids wired through `aria-describedby`.
 */
export function FormField({
  id,
  label,
  error,
  description,
  required = false,
  optional = false,
  className,
  children,
}: FormFieldProps) {
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  const controlProps: FormFieldControlProps = {
    id,
    ...(error ? { "aria-invalid": true as const } : {}),
    ...(describedBy ? { "aria-describedby": describedBy } : {}),
    ...(required ? { "aria-required": true as const } : {}),
  };

  return (
    <div
      data-invalid={error ? "true" : undefined}
      className={cn("flex flex-col gap-2", className)}
    >
      <Label htmlFor={id} className="gap-1">
        <span>{label}</span>
        {required ? (
          <span className="font-semibold text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
        {required ? <span className="sr-only">(required)</span> : null}
        {optional && !required ? (
          <span className="text-xs font-normal text-muted-foreground">(optional)</span>
        ) : null}
      </Label>

      {description ? (
        <p id={descriptionId} className="text-xs leading-5 text-muted-foreground">
          {description}
        </p>
      ) : null}

      {typeof children === "function" ? children(controlProps) : children}

      {error ? (
        <p id={errorId} role="alert" className={TYPOGRAPHY.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
