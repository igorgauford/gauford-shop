import { NextResponse } from "next/server";

import { clearCustomerCookie } from "@/lib/customer-auth";

export async function POST(request: Request) {
  clearCustomerCookie();
  return NextResponse.redirect(new URL("/minha-conta", request.url), {
    status: 303,
  });
}
