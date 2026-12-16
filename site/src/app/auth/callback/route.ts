import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles email-verification, password-reset and Google sign-in redirects.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const raw = searchParams.get("next") ?? "/explore";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/explore"; // no open redirects
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login`);
}
