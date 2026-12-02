type AdminAccess = "admin" | "guest" | "denied" | "unavailable";

export function isProtectedAdminPath(path: string) {
  return /^\/admin(?:\/|$)/.test(path) && !/^\/admin\/login\/?$/.test(path);
}

export function createAdminAccess(projectUrl: string, publicKey: string, fetchImpl: typeof fetch = fetch) {
  const origin = new URL(projectUrl).origin;
  const roleUrl = new URL("/rest/v1/rpc/is_admin", origin);
  let cached: { token: string; until: number; result: Promise<AdminAccess> } | undefined;

  async function readRole(token: string): Promise<AdminAccess> {
    try {
      // Use the unwrapped fetch to check this exact caller with the existing RLS predicate.
      const response = await fetchImpl(roleUrl, {
        method: "POST",
        headers: { apikey: publicKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: "{}",
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 401) return "guest";
      if (!response.ok) return "unavailable";
      const allowed = await response.json();
      if (allowed === true) return "admin";
      if (allowed === false) return "denied";
    } catch {
      // A malformed response, timeout or network error must leave the gate closed.
    }
    return "unavailable";
  }

  function forToken(token?: string | null): Promise<AdminAccess> {
    if (!token || token === publicKey) return Promise.resolve("guest");
    if (cached?.token === token && Date.now() < cached.until) return cached.result;
    const result = readRole(token);
    cached = { token, until: Date.now() + 15_000, result };
    result.then(access => {
      if (access === "unavailable" && cached?.result === result) cached = undefined;
    });
    return result;
  }

  const adminFetch: typeof fetch = async (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(request ? request.url : String(input), origin);
    if (url.origin !== origin) return new Response(null, { status: 403 });
    // Auth requests must be able to refresh sessions and sign out while the data gate is closed.
    if (url.pathname.startsWith("/auth/v1/")) return fetchImpl(input, init);

    const headers = new Headers(init?.headers ?? request?.headers);
    const token = headers.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const access = await forToken(token);
    if (access === "admin") return fetchImpl(input, init);
    const status = access === "guest" ? 401 : access === "denied" ? 403 : 503;
    return Response.json({ message: "Administrator access could not be granted." }, { status });
  };

  return { forToken, fetch: adminFetch };
}
