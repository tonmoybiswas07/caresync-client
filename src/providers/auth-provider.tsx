"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AuthRequestError,
  createSessionExpiredFeedback,
  toAuthErrorFeedback,
} from "@/lib/auth/errors";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  subscribeToSessionExpired,
} from "@/lib/auth/session";
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "@/services/auth.service";
import type {
  AuthErrorState,
  AuthState,
  LoginRequest,
  RegisterRequest,
  User,
  UserRole,
} from "@/types/auth";

export interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  role: UserRole | null;
  /** True while any auth action (restore, login, register, logout) is pending. */
  isLoading: boolean;
  /** True while an existing in-memory token is being validated with `/auth/me`. */
  isInitializing: boolean;
  isLoggingIn: boolean;
  isRegistering: boolean;
  isLoggingOut: boolean;
  /**
   * Signs in through `POST /auth/login`, keeps the access token in memory, and
   * resolves with the safe user. Rejects with `AuthRequestError` and stores
   * user-safe feedback in `error`/`fieldErrors`.
   */
  login: (input: LoginRequest) => Promise<User>;
  /**
   * Creates a patient account through `POST /auth/register`. Does not start a
   * session (the backend returns only `{ user }`). Rejects with
   * `AuthRequestError` and stores safe feedback.
   */
  register: (input: RegisterRequest) => Promise<User>;
  /**
   * Calls `POST /auth/logout` when a token exists, then always clears the
   * in-memory session locally. Never rejects: the client must discard the
   * token even when the stateless logout request fails.
   */
  logout: () => Promise<void>;
  /**
   * Re-validates the in-memory token with `GET /auth/me`. No request is made
   * when no token exists. Resolves with the user, or `null` after clearing the
   * session when validation fails.
   */
  refreshUser: () => Promise<User | null>;
  /** Clears the last auth error without changing session state. */
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const UNAUTHENTICATED_STATE: AuthState = {
  status: "unauthenticated",
  user: null,
  pendingAction: null,
  error: null,
};

function getInitialState(): AuthState {
  if (getAccessToken() !== null) {
    return {
      status: "loading",
      user: null,
      pendingAction: "restoring",
      error: null,
    };
  }
  return UNAUTHENTICATED_STATE;
}

type SessionValidationResult =
  | { status: "authenticated"; user: User; error: null }
  | { status: "unauthenticated"; user: null; error: AuthErrorState | null };

/** Validates the in-memory token once against `GET /auth/me` without touching React state. */
async function validateSession(): Promise<SessionValidationResult> {
  try {
    const user = await getCurrentUser();

    // The token may have been cleared (logout or another 401) while the request was in flight.
    if (getAccessToken() === null) {
      return { status: "unauthenticated", user: null, error: null };
    }

    return { status: "authenticated", user, error: null };
  } catch (error) {
    clearAccessToken();
    return {
      status: "unauthenticated",
      user: null,
      error: toAuthErrorFeedback(error, "session"),
    };
  }
}

function toValidatedState(result: SessionValidationResult): AuthState {
  return {
    status: result.status,
    user: result.user,
    pendingAction: null,
    error: result.error,
  };
}

/**
 * Authentication provider backed by the verified CareSync API endpoints.
 *
 * Token strategy:
 * - The short-lived access JWT lives only in module memory (`lib/auth/session.ts`).
 * - It is never written to localStorage, sessionStorage, or a readable cookie.
 * - The backend currently has no refresh endpoint and sets no HttpOnly cookie,
 *   so a full page reload ends the session (no token is persisted and no
 *   `/auth/me` request is sent without a token).
 *
 * Request discipline:
 * - No requests are made on mount unless an in-memory token exists (for
 *   example after a Fast Refresh/provider remount); that token is validated
 *   with one `GET /auth/me` call.
 * - There is no client refresh loop: the backend exposes no refresh endpoint,
 *   and a `401` on an authenticated request clears the token once in the API
 *   client and moves this provider to `unauthenticated`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(getInitialState);
  const restoreStartedRef = useRef(false);

  const validateCurrentUser = useCallback(async (): Promise<User | null> => {
    const result = await validateSession();
    setState(toValidatedState(result));
    return result.status === "authenticated" ? result.user : null;
  }, []);

  useEffect(() => {
    // StrictMode invokes effects twice; this guard ensures at most one restore
    // request per provider mount (and zero when no token is present).
    if (restoreStartedRef.current) {
      return;
    }
    restoreStartedRef.current = true;

    if (getAccessToken() === null) {
      return;
    }

    // Initial state already reflects loading/restoring for an existing token.
    void validateSession().then((result) => {
      setState(toValidatedState(result));
    });
  }, []);

  useEffect(() => {
    return subscribeToSessionExpired(() => {
      setState({
        status: "unauthenticated",
        user: null,
        pendingAction: null,
        error: createSessionExpiredFeedback(),
      });
    });
  }, []);

  const login = useCallback(async (input: LoginRequest): Promise<User> => {
    setState((previous) => ({
      ...previous,
      pendingAction: "login",
      error: null,
    }));

    try {
      const result = await loginRequest(input);
      setAccessToken(result.accessToken);
      setState({
        status: "authenticated",
        user: result.user,
        pendingAction: null,
        error: null,
      });
      return result.user;
    } catch (error) {
      clearAccessToken();
      const feedback = toAuthErrorFeedback(error, "login");
      setState({
        status: "unauthenticated",
        user: null,
        pendingAction: null,
        error: feedback,
      });
      throw new AuthRequestError(feedback, error);
    }
  }, []);

  const register = useCallback(async (input: RegisterRequest): Promise<User> => {
    setState((previous) => ({
      ...previous,
      pendingAction: "register",
      error: null,
    }));

    try {
      const user = await registerRequest(input);
      setState((previous) => ({
        ...previous,
        pendingAction: null,
        error: null,
      }));
      return user;
    } catch (error) {
      const feedback = toAuthErrorFeedback(error, "register");
      setState((previous) => ({
        ...previous,
        pendingAction: null,
        error: feedback,
      }));
      throw new AuthRequestError(feedback, error);
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    setState((previous) => ({
      ...previous,
      pendingAction: "logout",
      error: null,
    }));

    try {
      if (getAccessToken() !== null) {
        await logoutRequest();
      }
    } catch {
      // Stateless logout is best-effort on the server. Always clear locally.
    } finally {
      clearAccessToken();
      setState((previous) => {
        // If the logout request itself returned 401 (the token was already
        // invalid/expired), the shared API client has already recorded
        // session-expired feedback. Keep that message for the login page
        // instead of replacing it with a blank signed-out state.
        if (
          previous.status === "unauthenticated" &&
          previous.error?.code === "SESSION_EXPIRED"
        ) {
          return { ...previous, pendingAction: null };
        }
        return UNAUTHENTICATED_STATE;
      });
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (getAccessToken() === null) {
      setState(UNAUTHENTICATED_STATE);
      return null;
    }

    setState((previous) => ({
      ...previous,
      status: "loading",
      pendingAction: "restoring",
      error: null,
    }));

    return validateCurrentUser();
  }, [validateCurrentUser]);

  const clearError = useCallback((): void => {
    setState((previous) =>
      previous.error === null ? previous : { ...previous, error: null },
    );
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const { pendingAction, user } = state;

    return {
      ...state,
      isAuthenticated: state.status === "authenticated" && user !== null,
      role: user?.role ?? null,
      isLoading: pendingAction !== null,
      isInitializing: state.status === "loading",
      isLoggingIn: pendingAction === "login",
      isRegistering: pendingAction === "register",
      isLoggingOut: pendingAction === "logout",
      login,
      register,
      logout,
      refreshUser,
      clearError,
    };
  }, [state, login, register, logout, refreshUser, clearError]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
