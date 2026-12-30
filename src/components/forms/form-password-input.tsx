"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface FormPasswordInputProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: ReactNode;
  description?: string;
  required?: boolean;
  optional?: boolean;
  id?: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  className?: string;
  fieldClassName?: string;
  /**
   * Noun used in the toggle's accessible name (`Show <noun>` / `Hide <noun>`).
   * Defaults to `"password"`; pass `"confirm password"` for confirmation fields.
   */
  visibilityLabel?: string;
}

/**
 * Password field with a keyboard-accessible visibility toggle. The toggle
 * reports its state via `aria-pressed` and an explicit label.
 */
export function FormPasswordInput<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  required = false,
  optional = false,
  id,
  placeholder,
  autoComplete,
  disabled,
  className,
  fieldClassName,
  visibilityLabel = "password",
}: FormPasswordInputProps<TFieldValues>) {
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-${String(name)}`;
  const [visible, setVisible] = useState(false);
  const { field, fieldState } = useController({ control, name });
  const error = fieldState.error?.message;
  const value = typeof field.value === "string" ? field.value : "";

  return (
    <FormField
      id={inputId}
      label={label}
      description={description}
      error={error}
      required={required}
      optional={optional}
      className={fieldClassName}
    >
      {(controlProps) => (
        <div className="relative">
          <Input
            ref={field.ref}
            id={controlProps.id}
            name={field.name}
            type={visible ? "text" : "password"}
            value={value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder={placeholder}
            autoComplete={autoComplete}
            disabled={disabled ?? field.disabled}
            aria-invalid={controlProps["aria-invalid"]}
            aria-describedby={controlProps["aria-describedby"]}
            aria-required={controlProps["aria-required"]}
            className={cn("pr-11", className)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setVisible((current) => !current)}
            disabled={disabled ?? field.disabled}
            aria-label={visible ? `Hide ${visibilityLabel}` : `Show ${visibilityLabel}`}
            aria-pressed={visible}
            aria-controls={controlProps.id}
            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground focus-visible:ring-offset-card"
          >
            {visible ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      )}
    </FormField>
  );
}
