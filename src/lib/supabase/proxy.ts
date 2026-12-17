import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnvironment } from "./env";

/**
 * Refreshes Supabase Auth cookies before rendering. This is session maintenance,
 * not route authorization; protected operations must verify claims and enforce
 * role/RLS rules in their server-side data path.
 */
export async function updateSupabaseSession(request: NextRequest) {
  const environment = getSupabasePublicEnvironment();
  if (!environment) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(environment.url, environment.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  // Keep this call immediately after client creation: it validates the JWT and
  // allows the SSR client to refresh expired sessions and return updated cookies.
  await supabase.auth.getClaims();

  return response;
}
