"use server";

import { db } from "@/lib/db";

interface OrderData {
  status: "PENDING" | "APPROVED";
  buyer_nickname: string;
  buyer_server: string;
  buyer_email: string;
  buyer_phone: string;
  product_name: string;
  product_amount: number;
  product_price: number;
}

export default async function createCryptoOrder(data: OrderData) {
  const response = await fetch(
    "https://api.crypto4pay.com.br/v1/currencies/:chainid/currencies/137",
    {
      headers: {
        "x-api-key": `${process.env.CRYPTO_API_KEY}`,
      },
      method: "GET",
    },
  );

  const json = await response.json();

  console.log(json);

  return null;
}
