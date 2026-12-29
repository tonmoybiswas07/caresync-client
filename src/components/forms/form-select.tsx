"use client";

import { useId, type ReactNode } from "react";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { FormField } from "@/components/shared/form-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FormSelectProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: ReactNode;
  /** Options rendered in the dropdown. Values are strings; use `""` for "unselected". */
  options: readonly SelectOption[];
  placeholder?: string;
  description?: string;
  required?: boolean;
  optional?: boolean;
  disabled?: boolean;
  id?: string;
  /** Classes for the select trigger. */
  className?: string;
  /** Classes for the outer field wrapper. */
  fieldClassName?: string;
}

/**
 * React Hook Form select built on the shadcn/Base UI Select. Empty-string
 * values are treated as "no selection" so required validation can run.
 */
export function FormSelect<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder = "Select an option",
  description,
  required = false,
  optional = false,
  disabled,
  id,
  className,
  fieldClassName,
}: FormSelectProps<TFieldValues>) {
  const generatedId = useId();
  const selectId = id ?? `${generatedId}-${String(name)}`;
  const { field, fieldState } = useController({ control, name });
  const error = fieldState.error?.message;

  const rawValue = field.value;
  const selectedValue = typeof rawValue === "string" && rawValue.length > 0 ? rawValue : null;
  const items = options.map((option) => ({ value: option.value, label: option.label }));

  return (
    <FormField
      id={selectId}
      label={label}
      description={description}
      error={error}
      required={required}
      optional={optional}
      className={fieldClassName}
    >
      {(controlProps) => (
        <Select
          items={items}
          name={field.name}
          value={selectedValue}
          onValueChange={(nextValue) => {
            field.onChange(typeof nextValue === "string" ? nextValue : "");
          }}
          disabled={disabled ?? field.disabled}
          required={required}
        >
          <SelectTrigger
            id={controlProps.id}
            aria-invalid={controlProps["aria-invalid"]}
            aria-describedby={controlProps["aria-describedby"]}
            aria-required={controlProps["aria-required"]}
            onBlur={field.onBlur}
            className={cn(className)}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
