"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormInput } from "@/components/forms/form-input";
import { FormPasswordInput } from "@/components/forms/form-password-input";
import { FormSelect, type SelectOption } from "@/components/forms/form-select";
import { FormTextarea } from "@/components/forms/form-textarea";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/**
 * Local, non-business schema used only to demonstrate the form foundation.
 * It is intentionally unrelated to the auth or appointment schemas.
 */
const previewFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, { error: "Full name is required." })
    .max(80, { error: "Full name must be at most 80 characters." }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, { error: "Email address is required." })
    .pipe(z.email({ error: "Enter a valid email address." })),
  password: z.string().min(8, { error: "Password must be at least 8 characters." }),
  category: z.string().min(1, { error: "Select a category." }),
  notes: z.string().max(200, { error: "Notes must be at most 200 characters." }).optional(),
});

type PreviewFormValues = z.infer<typeof previewFormSchema>;

const categoryOptions: readonly SelectOption[] = [
  { value: "option-a", label: "Option A" },
  { value: "option-b", label: "Option B" },
  { value: "option-c", label: "Option C" },
];

/**
 * Development-only React Hook Form + Zod demo. Submitting validates locally
 * and simulates a short request; no data leaves the browser.
 */
export function FormPreview() {
  const [validatedFieldCount, setValidatedFieldCount] = useState<number | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<PreviewFormValues>({
    resolver: zodResolver(previewFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      category: "",
      notes: "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (values: PreviewFormValues) => {
    setValidatedFieldCount(null);
    // Simulate a network request so the loading submit button can be inspected.
    await new Promise((resolve) => setTimeout(resolve, 800));
    setValidatedFieldCount(Object.keys(values).length);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormInput
          control={control}
          name="fullName"
          label="Full name"
          placeholder="Enter a full name"
          autoComplete="name"
          required
          description="Text input with a required indicator and helper text."
        />
        <FormInput
          control={control}
          name="email"
          type="email"
          label="Email address"
          placeholder="name@example.com"
          autoComplete="email"
          required
          description="Email input with format validation."
        />
        <FormPasswordInput
          control={control}
          name="password"
          label="Password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          required
          description="Password input with a show/hide toggle."
        />
        <FormSelect
          control={control}
          name="category"
          label="Category"
          placeholder="Select a category"
          options={categoryOptions}
          required
          description="Select field built on the shadcn Select primitive."
        />
        <FormTextarea
          control={control}
          name="notes"
          label="Notes"
          placeholder="Optional supporting text"
          optional
          rows={3}
          description="Optional textarea limited to 200 characters."
          fieldClassName="sm:col-span-2"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SubmitButton loading={isSubmitting} loadingText="Validating…" className="w-full sm:w-auto">
          Validate form
        </SubmitButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            reset();
            setValidatedFieldCount(null);
          }}
          disabled={isSubmitting}
          className="w-full sm:w-auto"
        >
          Reset
        </Button>
      </div>

      <div aria-live="polite">
        {validatedFieldCount !== null ? (
          <Alert variant="success">
            <CircleCheck aria-hidden="true" />
            <AlertTitle>Validation passed</AlertTitle>
            <AlertDescription>
              {validatedFieldCount} fields were validated locally in this preview. Nothing was
              sent or stored.
            </AlertDescription>
          </Alert>
        ) : null}
      </div>
    </form>
  );
}
