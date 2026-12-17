"use client";

import type { ReactNode } from "react";
import { Suspense } from "react";
import { StoreProvider } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SiteHeader } from "./SiteHeader";

export function AppShell({ children }: { children: ReactNode }) {
  const cloudAuthEnabled = isSupabaseConfigured();

  return (
    <StoreProvider>
      <Suspense fallback={<div className="site-header" aria-hidden="true" />}>
        <SiteHeader />
      </Suspense>
      {cloudAuthEnabled && (
        <div className="site-content">
          <div className="demo-warning" role="status">
            <strong>Cloud authentication and property submission/review are connected.</strong>
            <span>Viewing requests, saved properties, agreements, complaints and the notification inbox are still being migrated to persistent workflows. Property images currently use external HTTPS URLs; managed image storage is not yet released. Do not enter identity documents, payment details or confidential tenancy information until the relevant workflows are released.</span>
          </div>
        </div>
      )}
      <div className="site-content">{children}</div>
    </StoreProvider>
  );
}
