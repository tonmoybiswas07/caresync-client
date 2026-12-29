"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface FormInputProps<TFieldValues extends FieldValues>
  extends Omit<
    ComponentProps<typeof Input>,
    "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "ref" | "id"
  > {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: ReactNode;
  description?: string;
  required?: boolean;
  optional?: boolean;
  /** Optional id override. Generated from `useId` when omitted. */
  id?: string;
  /** Classes for the input element (e.g. padding). */
  className?: string;
  /** Classes for the outer field wrapper. */
  fieldClassName?: string;
}

/**
 * React Hook Form text/email/etc. input wired to `FormField` so the label,
 * description, error message and ARIA attributes stay associated.
 */
export function FormInput<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  required = false,
  optional = false,
  id,
  className,
  fieldClassName,
  type = "text",
  disabled,
  ...inputProps
}: FormInputProps<TFieldValues>) {
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-${String(name)}`;
  const { field, fieldState } = useController({ control, name });
  const error = fieldState.error?.message;
  const value = field.value;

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
        <Input
          {...inputProps}
          ref={field.ref}
          id={controlProps.id}
          name={field.name}
          type={type}
          value={typeof value === "string" || typeof value === "number" ? value : ""}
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
