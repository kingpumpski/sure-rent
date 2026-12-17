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
            <strong>Cloud authentication is connected; operational data is still in prototype mode.</strong>
            <span>Property records, viewing requests, agreements, complaints and notifications have not yet been migrated to the database. Do not enter real identity documents, payment details or confidential tenancy information until those workflows are released.</span>
          </div>
        </div>
      )}
      <div className="site-content">{children}</div>
    </StoreProvider>
  );
}
