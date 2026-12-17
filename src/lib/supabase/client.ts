"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnvironment } from "./env";

let browserClient: SupabaseClient | null | undefined;

/**
 * Creates one browser client for the current browser runtime.
 * Returns null only when both public Supabase variables are absent (local demo).
 */
export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient !== undefined) return browserClient;

  const environment = getSupabasePublicEnvironment();
  browserClient = environment
    ? createBrowserClient(environment.url, environment.publishableKey)
    : null;

  return browserClient;
}
