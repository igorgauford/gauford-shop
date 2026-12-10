import { NextResponse } from "next/server";
import { publicUrl } from "@/lib/http/public-origin";

import { clearAdminCookie } from "@/lib/auth";

export async function POST(request: Request) {
  clearAdminCookie();
  return NextResponse.redirect(publicUrl(request, "/admin/login"), {
    status: 303,
  });
}
