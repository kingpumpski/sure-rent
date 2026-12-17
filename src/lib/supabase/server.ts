import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnvironment } from "./env";

/**
 * Creates a cookie-backed Supabase client for Server Components, Server Actions,
 * and Route Handlers. A null result means the app is running in local-demo mode.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const environment = getSupabasePublicEnvironment();
  if (!environment) return null;

  const cookieStore = await cookies();

  return createServerClient(environment.url, environment.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies. The root proxy refreshes
          // sessions and persists refreshed cookies before rendering.
        }
      },
    },
  });
}
