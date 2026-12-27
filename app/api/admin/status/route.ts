import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  const allowed = (process.env.ADMIN_EMAILS || "").split(",").map(email => email.trim().toLowerCase());
  return NextResponse.json({ isAdmin: !!session?.user?.email && allowed.includes(session.user.email.toLowerCase()) });
}
