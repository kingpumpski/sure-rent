import type { Metadata } from "next";
import "./globals.css";
import "./navigation.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "SureRent | Verified Properties in Ghana",
  description: "Find verified homes and apartments from trusted property owners across Ghana.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col"><AppShell>{children}</AppShell></body>
    </html>
  );
}
