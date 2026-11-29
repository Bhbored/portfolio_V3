import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  clearAdminSession,
  getAdminSession,
  setAdminSession,
  type AdminUser,
} from "../shared/api/api";

interface AuthState {
  user: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(() => Boolean(getAdminSession()));

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("portfolio-auth-expired", onExpired);
    return () =>
      window.removeEventListener("portfolio-auth-expired", onExpired);
  }, []);

  useEffect(() => {
    const session = getAdminSession();
    if (!session) {
      setLoading(false);
      return;
    }
    api("/api/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    })
      .then((data) => {
        const next = data as {
          token: string;
          refreshToken: string;
          email: string;
        };
        setAdminSession({
          email: next.email,
          token: next.token,
          refreshToken: next.refreshToken,
        });
        setUser({ email: next.email });
      })
      .catch(() => {
        clearAdminSession();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const data = await api<{
        token: string;
        refreshToken: string;
        email: string;
      }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setAdminSession({
        email: data.email,
        token: data.token,
        refreshToken: data.refreshToken,
      });
      setUser({ email: data.email });
      return {};
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Login failed",
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      /* still clear locally */
    }
    setAdminSession(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout }),
    [user, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
