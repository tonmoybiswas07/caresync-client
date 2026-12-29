"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { FormInput } from "@/components/forms/form-input";
import { FormPasswordInput } from "@/components/forms/form-password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ROLE_META } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { AuthRequestError, toAuthErrorFeedback } from "@/lib/auth/errors";
import { useAuth } from "@/providers/auth-provider";
import { loginSchema, type LoginFormValues } from "@/schemas/auth";
import type { AuthErrorState } from "@/types/auth";

const LOGIN_FIELDS = ["email", "password"] as const;

/**
 * Login form backed by the Part 03A auth foundation.
 *
 * Submit flow:
 * 1. React Hook Form + `loginSchema` validate and normalize the fields the same
 *    way the backend does (trimmed/lowercased email, unchanged password).
 * 2. `useAuth().login()` calls `POST /auth/login`, stores the access token in
 *    memory and updates the provider with the safe user returned by the API.
 * 3. On success the backend-provided user's role selects the workspace route
 *    (`ROLE_META[role].homePath`). The form never reads a role from user input.
 * 4. Failures surface safe copy from the provider (`error`) and, for backend
 *    validation responses, field-level messages on the matching inputs.
 */
export function LoginForm() {
  const router = useRouter();
  const {
    status,
    isAuthenticated,
    user,
    isLoggingIn,
    login,
    error: authError,
    clearError,
  } = useAuth();
  const submitLockRef = useRef(false);

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const authenticatedUser = isAuthenticated ? user : null;
  const isRestoringSession = status === "loading";

  useEffect(() => {
    if (!authenticatedUser) {
      return;
    }

    // Role comes from the user returned by the backend, never from form input.
    router.replace(ROLE_META[authenticatedUser.role].homePath);
  }, [authenticatedUser, router]);

  const applyServerFieldErrors = (feedback: AuthErrorState) => {
    const fieldErrors = LOGIN_FIELDS.flatMap((field) => {
      const message = feedback.fieldErrors[field];
      return message ? [[field, message] as const] : [];
    });

    fieldErrors.forEach(([field, message], index) => {
      setError(field, { type: "server", message }, { shouldFocus: index === 0 });
    });
  };

  const onValidSubmit = async (values: LoginFormValues) => {
    if (submitLockRef.current) {
      return;
    }

    submitLockRef.current = true;
    clearErrors();
    clearError();

    try {
      await login(values);
    } catch (error) {
      const feedback =
        error instanceof AuthRequestError ? error.feedback : toAuthErrorFeedback(error, "login");
      applyServerFieldErrors(feedback);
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
        <p className="font-heading text-lg font-semibold tracking-tight text-foreground">
          Checking your session…
        </p>
        <p className="max-w-xs text-sm leading-6 text-muted-foreground">
          One moment while we confirm your existing CareSync sign-in.
        </p>
      </div>
    );
  }

  if (authenticatedUser) {
    const portalName = ROLE_META[authenticatedUser.role].portalName.toLowerCase();

    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 py-10 text-center"
      >
        <LoadingSpinner label="" size="lg" />
        <p className="font-heading text-lg font-semibold tracking-tight text-foreground">
          You&apos;re signed in
        </p>
        <p className="max-w-xs text-sm leading-6 text-muted-foreground">
          Redirecting you to your {portalName}…
        </p>
      </div>
    );
  }

  const isSubmittingForm = isSubmitting || isLoggingIn;
  const errorTitle =
    authError?.code === "SESSION_EXPIRED" ? "Your session has expired" : "We couldn't sign you in";

  return (
    <div>
      <header className="space-y-2">
        <p className="text-xs font-semibold tracking-wider text-primary-strong uppercase">
          Account sign in
        </p>
        <h1
          id="login-heading"
          className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          Welcome back
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Sign in with your CareSync email and password to continue to your workspace.
        </p>
      </header>

      {authError ? (
        <Alert variant="destructive" className="mt-6">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>{errorTitle}</AlertTitle>
          <AlertDescription>{authError.message}</AlertDescription>
        </Alert>
      ) : null}

      <form
        className="mt-6 space-y-5"
        noValidate
        onSubmit={(event) => {
          void handleSubmit(onValidSubmit, onInvalidSubmit)(event);
        }}
      >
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
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          disabled={isSubmittingForm}
          className="h-11"
        />

        <SubmitButton
          loading={isSubmittingForm}
          loadingText="Signing in…"
          className="h-11 w-full"
        >
          <LogIn className="size-4" aria-hidden="true" />
          Sign in
        </SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm leading-6 text-muted-foreground">
        New to CareSync?{" "}
        <Link
          href={ROUTES.auth.register}
          className="rounded-sm font-semibold text-primary-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          Register as a patient
        </Link>
      </p>
    </div>
  );
}
