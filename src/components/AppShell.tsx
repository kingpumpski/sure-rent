"use client";

import type { ReactNode } from "react";
import { Suspense } from "react";
import { StoreProvider } from "@/lib/store";
import { SiteHeader } from "./SiteHeader";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <Suspense fallback={<div className="site-header" aria-hidden="true" />}>
        <SiteHeader />
      </Suspense>
      <div className="site-content">{children}</div>
    </StoreProvider>
  );
}
