import { NextResponse } from "next/server";

import { clearAdminCookie } from "@/lib/auth";

export async function POST(request: Request) {
  clearAdminCookie();
  return NextResponse.redirect(new URL("/admin/login", request.url), {
    status: 303,
  });
}
