"use client";

import { Search, X } from "lucide-react";
import { useId, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called when the user presses Enter or submits the search form. */
  onSubmit?: (value: string) => void;
  label?: string;
  /** Visually hide the label while keeping it available to screen readers. */
  hideLabel?: boolean;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/**
 * Accessible search field with a clear button. Fully controlled: pass
 * `value` and update it from `onChange`.
 */
export function SearchInput({
  value,
  onChange,
  onSubmit,
  label = "Search",
  hideLabel = true,
  placeholder = "Search…",
  disabled = false,
  id,
  className,
}: SearchInputProps) {
  const generatedId = useId();
  const inputId = id ?? `search-${generatedId}`;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.(value);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className={cn("w-full", className)}>
      <Label htmlFor={inputId} className={cn(hideLabel && "sr-only")}>
        {label}
      </Label>
      <div className="relative mt-2">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={inputId}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete="off"
          enterKeyHint="search"
          className="pr-11 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value.length > 0 && !disabled ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </form>
  );
}
