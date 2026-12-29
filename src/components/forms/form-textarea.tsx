"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface FormTextareaProps<TFieldValues extends FieldValues>
  extends Omit<
    ComponentProps<typeof Textarea>,
    "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "ref" | "id"
  > {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: ReactNode;
  description?: string;
  required?: boolean;
  optional?: boolean;
  id?: string;
  /** Classes for the textarea element. */
  className?: string;
  /** Classes for the outer field wrapper. */
  fieldClassName?: string;
}

/** Multiline text field wired to React Hook Form and `FormField`. */
export function FormTextarea<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  required = false,
  optional = false,
  id,
  className,
  fieldClassName,
  rows = 4,
  disabled,
  ...textareaProps
}: FormTextareaProps<TFieldValues>) {
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-${String(name)}`;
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
        <Textarea
          {...textareaProps}
          ref={field.ref}
          id={controlProps.id}
          name={field.name}
          rows={rows}
          value={value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          disabled={disabled ?? field.disabled}
          aria-invalid={controlProps["aria-invalid"]}
          aria-describedby={controlProps["aria-describedby"]}
          aria-required={controlProps["aria-required"]}
          className={cn(className)}
        />
      )}
    </FormField>
  );
}
