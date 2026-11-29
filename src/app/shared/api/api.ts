const STORAGE_KEY = "portfolio-admin:v1";

export interface AdminSession {
  email: string;
  token: string;
  refreshToken: string;
}

export interface AdminUser {
  email: string;
}

function apiBase(): string {
  return (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3002").replace(
    /\/+$/,
    "",
  );
}

function tokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    ) as { exp?: number };
    if (typeof payload.exp !== "number") return true;
    return payload.exp * 1000 <= Date.now() + 5000;
  } catch {
    return true;
  }
}

export function getAdminSession(): AdminSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (!parsed.email || !parsed.token || !parsed.refreshToken) return null;
    return {
      email: parsed.email,
      token: parsed.token,
      refreshToken: parsed.refreshToken,
    };
  } catch {
    return null;
  }
}

export function setAdminSession(session: AdminSession | null): void {
  if (!session) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearAdminSession(): void {
  setAdminSession(null);
  window.dispatchEvent(new Event("portfolio-auth-expired"));
}

let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const session = getAdminSession();
    if (!session?.refreshToken) return false;
    const response = await fetch(`${apiBase()}/api/auth/refresh`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (!response.ok) {
      clearAdminSession();
      return false;
    }
    const data = (await response.json()) as {
      token: string;
      refreshToken: string;
      email: string;
    };
    setAdminSession({
      email: data.email,
      token: data.token,
      refreshToken: data.refreshToken,
    });
    return true;
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (data.error) return data.error;
  } catch {
    /* ignore */
  }
  return `Request failed with status ${response.status}`;
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
  retried = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");
  let session = getAdminSession();
  const skipRefresh =
    path === "/api/auth/login" || path === "/api/auth/refresh";
  if (session?.token && tokenExpired(session.token) && !skipRefresh) {
    await refreshSession();
    session = getAdminSession();
  }
  if (
    session?.token &&
    !headers.has("Authorization") &&
    path !== "/api/auth/login"
  ) {
    headers.set("Authorization", `Bearer ${session.token}`);
  }

  const response = await fetch(`${apiBase()}${path}`, { ...init, headers });
  if (response.status === 204) {
    return undefined as T;
  }
  if (response.status === 401 && !retried && !skipRefresh) {
    const ok = await refreshSession();
    if (ok) return api<T>(path, init, true);
    clearAdminSession();
    throw new Error(await parseError(response));
  }
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return (await response.json()) as T;
}

export async function apiDownload(
  path: string,
): Promise<{ blob: Blob; filename: string }> {
  const data = await api<unknown>(path)
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], {
    type: "application/json",
  })
  const exportedAt =
    data && typeof data === "object" && "exportedAt" in data
      ? String((data as { exportedAt?: string }).exportedAt ?? "")
      : ""
  const stamp = exportedAt.replace(/[:.]/g, "-") || "snapshot"
  return { blob, filename: `portfolio-v1-${stamp}.json` }
}
