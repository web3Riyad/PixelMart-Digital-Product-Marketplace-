import { authClient } from "./auth-client";

/**
 * Authenticated fetch wrapper that automatically attaches the current
 * Better Auth session token as `Authorization: Bearer <token>`.
 */
export async function authFetch(url: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});

  try {
    const sessionRes = await authClient.getSession();
    const token = sessionRes?.data?.session?.token;
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  } catch {
    // Let backend respond 401 if session cannot be retrieved
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: options.credentials ?? "include",
  });
}
