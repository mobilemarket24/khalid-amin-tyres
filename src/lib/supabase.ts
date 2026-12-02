import { createClient } from "@supabase/supabase-js";
import { createAdminAccess, isProtectedAdminPath } from "./adminAccess";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error("Missing PUBLIC_SUPABASE_URL in .env file");
}

if (!supabaseAnonKey) {
  throw new Error("Missing PUBLIC_SUPABASE_ANON_KEY in .env file");
}

const adminAccess = createAdminAccess(supabaseUrl, supabaseAnonKey);
const protectedPage = typeof window !== "undefined" && isProtectedAdminPath(window.location.pathname);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  ...(protectedPage && { global: { fetch: adminAccess.fetch } }),
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export async function verifyAdminAccess() {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return "unavailable";
    return await adminAccess.forToken(data.session?.access_token);
  } catch {
    return "unavailable";
  }
}
