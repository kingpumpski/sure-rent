"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnvironment } from "./env";
import type { Database } from "./database.types";

let browserClient: SupabaseClient<Database> | null | undefined;

/**
 * Creates one browser client for the current browser runtime.
 * Returns null only when both public Supabase variables are absent (local demo).
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> | null {
  if (browserClient !== undefined) return browserClient;

  const environment = getSupabasePublicEnvironment();
  browserClient = environment
    ? createBrowserClient<Database>(environment.url, environment.publishableKey)
    : null;

  return browserClient;
}
