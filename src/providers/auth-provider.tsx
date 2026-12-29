"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  getAccessToken,
  getServerAccessToken,
  subscribeToAccessToken,
} from "@/lib/auth/session";

export interface AuthContextValue {
  /**
   * True while an access token is held in memory. Sign-in is not implemented
   * yet, so this is `false` until the authentication feature is connected.
   */
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Auth state foundation.
 *
 * Only the token-presence slice is wired for now. The authentication feature
 * will extend this provider with the signed-in user, role, login, logout, and
 * session hydration (`GET /auth/me`). There is deliberately no mock user.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const accessToken = useSyncExternalStore(
    subscribeToAccessToken,
    getAccessToken,
    getServerAccessToken,
  );

  const value = useMemo<AuthContextValue>(
    () => ({ isAuthenticated: accessToken !== null }),
    [accessToken],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
