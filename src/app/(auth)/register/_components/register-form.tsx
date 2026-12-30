"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { FormInput } from "@/components/forms/form-input";
import { FormPasswordInput } from "@/components/forms/form-password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { ROLE_META } from "@/constants/roles";
import { AUTH_QUERY_PARAMS, ROUTES } from "@/constants/routes";
import { AuthRequestError, toAuthErrorFeedback } from "@/lib/auth/errors";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import {
  PASSWORD_REQUIREMENTS_HINT,
  registerSchema,
  type RegisterFormValues,
} from "@/schemas/auth";
import type { AuthErrorState } from "@/types/auth";

/** Fields rendered by this form; backend field errors are mapped onto these keys. */
const REGISTER_FIELDS = ["name", "email", "password", "confirmPassword"] as const;

const LOGIN_LINK_CLASS =
  "rounded-sm font-semibold text-primary-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

/** Short, status-aware heading shared by the inline alert and error toast. */
function getRegisterErrorTitle(error: AuthErrorState): string {
  if (error.code === "EMAIL_ALREADY_EXISTS") {
    return "Email already registered";
  }
  if (error.code === "NETWORK_ERROR" || error.code === "REQUEST_TIMEOUT") {
    return "Connection problem";
  }
  if (error.status === 429) {
    return "Too many attempts";
  }
  if (error.status === 400 || error.status === 422) {
    return "Check your details";
  }
  if (error.status !== null && error.status >= 500) {
    return "CareSync is temporarily unavailable";
  }
  return "We couldn't create your account";
}

/**
 * Patient registration form backed by the Part 03A auth foundation.
 *
 * Verified backend contract (`POST /api/v1/auth/register`):
 * - Accepts exactly `{ name, email, password }`; there is no phone, role, or
 *   other profile field in the registration schema.
 * - Returns `201 { data: { user } }` and does **not** issue a token, so the
 *   patient is not signed in automatically and is redirected to `/login`.
 * - No email verification step exists, so none is shown.
 *
 * Submit flow:
 * 1. React Hook Form + `registerSchema` validate and normalize the fields the
 *    same way the backend does (trimmed name, trimmed/lowercased email).
 * 2. `confirmPassword` is a client-only check and is never sent to the API.
 * 3. `useAuth().register()` calls `POST /auth/register` through the shared
 *    service and Axios client.
 * 4. On success the patient is sent to `/login?registered=1`, where the login
 *    page shows a success notice.
 * 5. Failures surface safe copy from the provider (`error`) and, for backend
 *    validation responses, field-level messages on the matching inputs. The
 *    same safe copy is announced through Sonner.
 */
export function RegisterForm() {
  const router = useRouter();
  const {
    status,
    isAuthenticated,
    user,
    isRegistering,
    isLoggingOut,
    register,
    logout,
    error: authError,
    clearError,
  } = useAuth();
  const submitLockRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    trigger,
    getValues,
    reset,
    formState: { isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  // Clear stale feedback when entering or leaving the page so an error from
  // another auth screen is never shown here (or carried over to /login).
  useEffect(() => {
    clearError();
    return () => clearError();
  }, [clearError]);

  const passwordValue = useWatch({ control, name: "password" });

  useEffect(() => {
    // Keep the confirmation check in sync when the password changes after the
    // patient has already typed a confirmation.
    if (getValues("confirmPassword").length > 0) {
      void trigger("confirmPassword");
    }
  }, [passwordValue, getValues, trigger]);

  const authenticatedUser = isAuthenticated ? user : null;
  const isRestoringSession = status === "loading";

  const applyServerFieldErrors = (feedback: AuthErrorState) => {
    const fieldErrors = REGISTER_FIELDS.flatMap((field) => {
      const message = feedback.fieldErrors[field];
      return message ? [[field, message] as const] : [];
    });

    fieldErrors.forEach(([field, message]) => {
      setError(field, { type: "server", message });
    });

    const firstErrorField = fieldErrors[0]?.[0];
    if (!firstErrorField) {
      return;
    }

    // Inputs are disabled while the request is in flight, so focus the first
    // invalid field on the next frame once the form has re-enabled.
    requestAnimationFrame(() => {
      const fieldElement = formRef.current?.elements.namedItem(firstErrorField);
      if (fieldElement instanceof HTMLElement) {
        fieldElement.focus();
      }
    });
  };

  const onValidSubmit = async (values: RegisterFormValues) => {
    if (submitLockRef.current) {
      return;
    }

    submitLockRef.current = true;
    clearErrors();
    clearError();

    try {
      // Send only the fields accepted by POST /auth/register. Confirm password
      // is a client-side check and is intentionally omitted.
      const createdUser = await register({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      reset();
      toast.success("Patient account created", {
        description: `Welcome to CareSync, ${createdUser.name}. Sign in to continue.`,
      });

      const loginHref = `${ROUTES.auth.login}?${AUTH_QUERY_PARAMS.registered}=${AUTH_QUERY_PARAMS.registeredValue}`;
      router.replace(loginHref);
    } catch (error) {
      const feedback =
        error instanceof AuthRequestError
          ? error.feedback
          : toAuthErrorFeedback(error, "register");
      applyServerFieldErrors(feedback);
      toast.error(getRegisterErrorTitle(feedback), { description: feedback.message });
    } finally {
      submitLockRef.current = false;
    }
  };

  const onInvalidSubmit = () => {
    clearError();
  };

  if (isRestoringSession) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 py-10 text-center"
      >
        <LoadingSpinner label="" size="lg" />
        <h1 className="font-heading text-lg font-semibold tracking-tight text-foreground">
          Checking your session…
        </h1>
        <p className="max-w-xs text-sm leading-6 text-muted-foreground">
          One moment while we confirm your existing CareSync sign-in.
        </p>
      </div>
    );
  }

  if (authenticatedUser) {
    const roleMeta = ROLE_META[authenticatedUser.role];

    return (
      <div>
        <header className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-primary-strong uppercase">
            Already signed in
          </p>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            You&apos;re signed in as {authenticatedUser.name}
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Registration creates a new patient account. To register a different patient, sign out
            of the current session first.
          </p>
        </header>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href={roleMeta.homePath}
            className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}
          >
            Go to your {roleMeta.portalName.toLowerCase()}
          </Link>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void logout()}
            disabled={isLoggingOut}
            aria-busy={isLoggingOut || undefined}
            className="w-full sm:w-auto"
          >
            {isLoggingOut ? <LoadingSpinner label="" size="sm" /> : null}
            {isLoggingOut ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </div>
    );
  }

  const isSubmittingForm = isSubmitting || isRegistering;
  const errorTitle = authError ? getRegisterErrorTitle(authError) : null;

  return (
    <div>
      <header className="space-y-2">
        <p className="text-xs font-semibold tracking-wider text-primary-strong uppercase">
          Patient registration
        </p>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Create your patient account
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Register with your name, email, and a secure password to start booking care with
          CareSync.
        </p>
      </header>

      {authError && errorTitle ? (
        <Alert variant="destructive" className="mt-6">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>{errorTitle}</AlertTitle>
          <AlertDescription>
            {authError.message}
            {authError.code === "EMAIL_ALREADY_EXISTS" ? (
              <>
                {" "}
                <Link href={ROUTES.auth.login} className={LOGIN_LINK_CLASS}>
                  Sign in instead
                </Link>
              </>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <form
        ref={formRef}
        className="mt-6 space-y-5"
        noValidate
        onSubmit={(event) => {
          void handleSubmit(onValidSubmit, onInvalidSubmit)(event);
        }}
      >
        <FormInput
          control={control}
          name="name"
          type="text"
          label="Full name"
          placeholder="Your full name"
          autoComplete="name"
          required
          disabled={isSubmittingForm}
          className="h-11"
        />
        <FormInput
          control={control}
          name="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          disabled={isSubmittingForm}
          className="h-11"
        />
        <FormPasswordInput
          control={control}
          name="password"
          label="Password"
          placeholder="Create a password"
          description={PASSWORD_REQUIREMENTS_HINT}
          autoComplete="new-password"
          required
          disabled={isSubmittingForm}
          className="h-11"
        />
        <FormPasswordInput
          control={control}
          name="confirmPassword"
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          required
          disabled={isSubmittingForm}
          className="h-11"
          visibilityLabel="confirm password"
        />

        <SubmitButton
          loading={isSubmittingForm}
          loadingText="Creating your account…"
          className="h-11 w-full"
        >
          <UserPlus className="size-4" aria-hidden="true" />
          Create patient account
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm leading-6 text-muted-foreground">
        Already have a CareSync account?{" "}
        <Link href={ROUTES.auth.login} className={LOGIN_LINK_CLASS}>
          Sign in
        </Link>
      </p>
      <p className="mt-2 text-center text-xs leading-5 text-muted-foreground">
        This form creates patient accounts only. Operator and administrator accounts are managed by
        CareSync.
      </p>
    </div>
  );
}
