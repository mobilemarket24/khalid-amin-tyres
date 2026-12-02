// Triggers a Netlify build via a private Build Hook.
// The hook URL is kept server-side (NETLIFY_BUILD_HOOK_URL env var) so it is
// never exposed in the client bundle. Publishing requires the same admin
// membership that Supabase checks for catalog writes.

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method not allowed" };
  }

  const hookUrl = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!hookUrl) {
    return { statusCode: 500, body: "Build hook not configured (NETLIFY_BUILD_HOOK_URL)." };
  }

  const authHeader = event.headers?.authorization || event.headers?.Authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return { statusCode: 401, body: "Missing session token." };
  }

  // Verify the token belongs to a real, logged-in Supabase user.
  const supabaseUrl = process.env.PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return { statusCode: 500, body: "Supabase env vars not configured." };
  }

  const userHeaders = { apikey: supabaseKey, Authorization: `Bearer ${token}` };

  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: userHeaders,
    });
    if (!userRes.ok) {
      if (userRes.status === 401 || userRes.status === 403) {
        return { statusCode: 401, body: "Invalid or expired session." };
      }
      return { statusCode: 502, body: "Could not verify session." };
    }
  } catch {
    return { statusCode: 502, body: "Could not verify session." };
  }

  // Evaluate the live membership using the caller's token, never a service key.
  try {
    const roleRes = await fetch(`${supabaseUrl}/rest/v1/rpc/is_admin`, {
      method: "POST",
      headers: { ...userHeaders, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!roleRes.ok) {
      return { statusCode: 502, body: "Could not verify administrator access." };
    }
    const isAdmin = await roleRes.json();
    if (isAdmin === false) {
      return { statusCode: 403, body: "Administrator access required to publish." };
    }
    if (isAdmin !== true) {
      return { statusCode: 502, body: "Could not verify administrator access." };
    }
  } catch {
    return { statusCode: 502, body: "Could not verify administrator access." };
  }

  // Trigger the build.
  try {
    const res = await fetch(hookUrl, { method: "POST" });
    if (!res.ok) {
      return { statusCode: 502, body: "Failed to trigger build." };
    }
  } catch {
    return { statusCode: 502, body: "Failed to reach build hook." };
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ok: true }),
  };
}
