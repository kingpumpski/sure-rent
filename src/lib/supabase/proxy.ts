import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnvironment } from "./env";
import type { Database } from "./database.types";

function redirectWithSessionCookies(request: NextRequest, response: NextResponse, pathname: string, next?: string) {
  const target = request.nextUrl.clone();
  target.pathname = pathname;
  target.search = "";
  if (next) target.searchParams.set("next", next);
  const redirect = NextResponse.redirect(target);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "set-cookie") redirect.headers.set(key, value);
  });
  return redirect;
}

/**
 * Refreshes and verifies Supabase sessions, then applies a small route-level
 * access boundary. Database RLS remains authoritative for every data operation.
 */
export async function updateSupabaseSession(request: NextRequest) {
  const environment = getSupabasePublicEnvironment();
  if (!environment) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(environment.url, environment.publishableKey, {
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

  // getClaims verifies the JWT; a cookie alone is not proof of identity.
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = typeof claimsData?.claims?.sub === "string" ? claimsData.claims.sub : null;
  const pathname = request.nextUrl.pathname;
  const requiresAuthentication = [
    "/dashboard",
    "/account",
    "/inventory",
    "/agreements",
    "/notifications",
    "/complaints",
    "/reports",
    "/review",
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
    || pathname === "/properties/new"
    || (pathname.startsWith("/properties/") && pathname.endsWith("/edit"))
    || pathname === "/complaints/new";

  if (requiresAuthentication && !userId) {
    const next = request.nextUrl.pathname + request.nextUrl.search;
    return redirectWithSessionCookies(request, response, "/auth/sign-in", next);
  }

  if (userId && (pathname === "/review" || pathname.startsWith("/review/"))) {
    const { data: grants, error } = await supabase
      .from("role_grants")
      .select("role")
      .eq("user_id", userId)
      .eq("scope_type", "platform")
      .is("scope_id", null)
      .is("revoked_at", null)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);

    const allowed = !error && (grants ?? []).some((grant) =>
      grant.role === "officer" || grant.role === "platform_admin",
    );
    if (!allowed) {
      return redirectWithSessionCookies(request, response, "/dashboard");
    }
  }

  const ownerOnly = pathname === "/inventory"
    || pathname.startsWith("/inventory/")
    || pathname === "/properties/new"
    || pathname === "/agreements/new"
    || (pathname.startsWith("/properties/") && pathname.endsWith("/edit"));

  if (userId && ownerOnly) {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("account_type")
      .eq("id", userId)
      .maybeSingle();

    if (error || profile?.account_type !== "owner") {
      return redirectWithSessionCookies(request, response, "/dashboard");
    }
  }

  return response;
}
