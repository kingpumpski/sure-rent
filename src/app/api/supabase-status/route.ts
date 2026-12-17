import { NextResponse } from "next/server";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) {
    return NextResponse.json({ configured: false, reachable: false, message: "Supabase environment variables are not available." });
  }

  void url;
  void publishableKey;
  return NextResponse.json({
    configured: true,
    reachable: false,
    message: "Supabase variables are available. Live database access is not activated until project credentials and schema are confirmed.",
  });
}
