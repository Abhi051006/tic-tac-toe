import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const destination = new URL("/profile", url.origin);
  if (!code) return NextResponse.redirect(destination);
  const client = await createSupabaseServerClient();
  if (!client) return NextResponse.redirect(destination);
  await client.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(destination);
}
