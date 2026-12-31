"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, CircleCheck, LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { FormInput } from "@/components/forms/form-input";
import { FormPasswordInput } from "@/components/forms/form-password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ROLE_META } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { AuthRequestError, toAuthErrorFeedback } from "@/lib/auth/errors";
import { getPostLoginDestination } from "@/lib/auth/redirect";
import { useAuth } from "@/providers/auth-provider";
import { loginSchema, type LoginFormValues } from "@/schemas/auth";
import type { AuthErrorState } from "@/types/auth";

const LOGIN_FIELDS = ["email", "password"] as const;

export interface LoginFormProps {
  /**
   * True when the visitor arrived from a successful patient registration
   * (`/login?registered=1`). Registration does not start a session, so the
   * login page confirms the account was created before the patient signs in.
   */
  registrationSuccess?: boolean;
  /**
   * Untrusted `next` query value from the login URL. It is validated by
   * `getPostLoginDestination`: only a safe workspace path owned by the signed-in
   * user's backend role (or a safe doctor profile path for patients) is used;
   * otherwise the role dashboard is used.
   */
  returnTo?: string | null;
}

/** Short, status-aware heading shared by the inline alert and error toast. */
function getLoginErrorTitle(error: AuthErrorState): string {
  if (error.code === "SESSION_EXPIRED") {
    return "Your session has expired";
  }
  if (error.code === "NETWORK_ERROR" || error.code === "REQUEST_TIMEOUT") {
    return "Connection problem";
  }
  if (error.status === 401) {
    return "We couldn't sign you in";
  }
  if (error.status === 403) {
    return "Account unavailable";
  }
  if (error.status === 429) {
    return "Too many attempts";
  }
  if (error.status === 400 || error.status === 422) {
    return "Check your sign-in details";
  }
  if (error.status !== null && error.status >= 500) {
    return "CareSync is temporarily unavailable";
  }
  return "We couldn't sign you in";
}

/**
 * Login form backed by the Part 03A auth foundation.
 *
 * Submit flow:
 * 1. React Hook Form + `loginSchema` validate and normalize the fields the same
 *    way the backend does (trimmed/lowercased email, unchanged password).
 * 2. `useAuth().login()` calls `POST /auth/login`, stores the access token in
 *    memory and updates the provider with the safe user returned by the API.
 * 3. On success the backend-provided user's role selects the workspace route.
 *    A safe `next` path is honored when it belongs to that same role's
 *    workspace (patients may also return to a safe doctor profile path);
 *    otherwise the role's dashboard home is used. The form never reads a role
 *    from user input or the URL.
 * 4. Failures surface safe copy from the provider (`error`) and, for backend
 *    validation responses, field-level messages on the matching inputs. The
 *    same safe copy is announced through Sonner.
 *
 * Backend capabilities intentionally not shown: there is no refresh token or
 * persistent ("remember me") session, and no password-reset endpoint, so those
 * controls are omitted rather than faked.
 */
export function LoginForm({
  registrationSuccess = false,
  returnTo = null,
}: LoginFormProps = {}) {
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

    // Role comes from the user returned by the backend, never from form input
    // or the URL. `returnTo` is validated and must match that role's workspace.
    router.replace(getPostLoginDestination(authenticatedUser.role, returnTo));
  }, [authenticatedUser, returnTo, router]);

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
      const user = await login(values);
      toast.success("Signed in successfully", {
        description: `Welcome back, ${user.name}. Redirecting to your ${ROLE_META[user.role].portalName.toLowerCase()}…`,
      });
    } catch (error) {
      const feedback =
        error instanceof AuthRequestError ? error.feedback : toAuthErrorFeedback(error, "login");
      applyServerFieldErrors(feedback);
      toast.error(getLoginErrorTitle(feedback), { description: feedback.message });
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
    const portalName = ROLE_META[authenticatedUser.role].portalName.toLowerCase();

    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center gap-3 py-10 text-center"
      >
        <LoadingSpinner label="" size="lg" />
        <h1 className="font-heading text-lg font-semibold tracking-tight text-foreground">
          You&apos;re signed in
        </h1>
        <p className="max-w-xs text-sm leading-6 text-muted-foreground">
          Redirecting you to your {portalName}…
        </p>
      </div>
    );
  }

  const isSubmittingForm = isSubmitting || isLoggingIn;
  const errorTitle = authError ? getLoginErrorTitle(authError) : null;

  return (
    <div>
      <header className="space-y-2">
        <p className="text-xs font-semibold tracking-wider text-primary-strong uppercase">
          Account sign in
        </p>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Welcome back
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Sign in with your CareSync email and password to continue to your workspace.
        </p>
      </header>

      {registrationSuccess && !authError ? (
        <Alert variant="success" role="status" className="mt-6">
          <CircleCheck aria-hidden="true" />
          <AlertTitle>Account created successfully</AlertTitle>
          <AlertDescription>
            Your patient account is ready. Sign in with your email and password to continue.
          </AlertDescription>
        </Alert>
      ) : null}

      {authError && errorTitle ? (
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
