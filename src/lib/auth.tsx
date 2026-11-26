"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSWRConfig } from "swr";
import { api, browserTokens, storedUser } from "./api";
import type { AuthResponse, User } from "./types";

interface AuthState {
  user: User | null;
  ready: boolean;
  login(email: string, password: string): Promise<User>;
  register(fullName: string, email: string, password: string): Promise<User>;
  logout(): Promise<void>;
  setUser(user: User): void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const { mutate } = useSWRConfig();

  useEffect(() => {
    // Restore session from localStorage, then confirm it with the API (refreshes when needed).
    const cached = storedUser();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from browser storage after mount
    setUserState(cached);
    setReady(true);
    if (!cached) return;
    api.get<User>("/me").then(setUserState).catch((error) => {
      if (error?.status === 401) setUserState(null);
    });
  }, []);

  const accept = useCallback(
    (auth: AuthResponse) => {
      browserTokens.save(auth);
      setUserState(auth.user);
      void mutate(() => true, undefined, { revalidate: true });
      return auth.user;
    },
    [mutate],
  );

  const login = useCallback(
    async (email: string, password: string) => accept(await api.post<AuthResponse>("/auth/login", { email, password }, { auth: false })),
    [accept],
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) =>
      accept(await api.post<AuthResponse>("/auth/register", { full_name: fullName, email, password }, { auth: false })),
    [accept],
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* session may already be gone — clear locally anyway */
    }
    browserTokens.clear();
    setUserState(null);
    void mutate(() => true, undefined, { revalidate: false });
  }, [mutate]);

  const setUser = useCallback((next: User) => {
    setUserState(next);
    window.localStorage.setItem("cm.user", JSON.stringify(next));
  }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout, setUser }), [user, ready, login, register, logout, setUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export const isOrganizer = (user: User | null) => user?.role === "organizer" || user?.role === "admin";
