import { NextResponse } from "next/server";

import { clearCustomerCookie } from "@/lib/customer-auth";
import { publicUrl } from "@/lib/http/public-origin";

export async function POST(request: Request) {
  clearCustomerCookie();
  return NextResponse.redirect(publicUrl(request, "/minha-conta"), {
    status: 303,
  });
}
