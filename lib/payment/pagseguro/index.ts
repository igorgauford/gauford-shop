"use server";

import { db } from "@/lib/db";

const url = "https://api.pagseguro.com/orders";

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

export default async function createPixOrder(data: OrderData) {
  // const callbackUrl = `${process.env.NEXT_PUBLIC_WEBSITE_URL}/api/payment/pix?auth=${process.env.PAGSEGURO_CALLBACK_QUERY_TOKEN}`;
  const callbackUrl = `${process.env.NEXT_PUBLIC_WEBSITE_URL}api/payment/pix`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAGSEGURO_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reference_id: "ex-00001",
        customer: {
          name: data.buyer_nickname,
          email: data.buyer_email,
          tax_id: "12345678909",
        },
        items: [
          {
            name: data.product_name,
            quantity: 1,
            unit_amount: data.product_amount,
          },
        ],
        qr_codes: [
          {
            amount: {
              value: Math.round(
                (data.product_amount / 500) * data.product_price * 100,
              ),
            },
          },
        ],
        billing: {},
        notification_urls: [callbackUrl],
      }),
    });

    if (!response.ok) {
      console.log(await response.json());
      throw new Error("Failed to create order");
    }

    const body = await response.json();

    console.log(body);

    await db.kakeleCoinTransaction.create({
      data: {
        status: "PENDING",
        payment_id: body.id,
        buyer_nickname: data.buyer_nickname,
        buyer_server: data.buyer_server,
        buyer_email: data.buyer_email,
        buyer_phone: data.buyer_phone,
        product_name: data.product_name,
        product_amount: data.product_amount,
        product_price: data.product_price,
      },
    });

    return body.qr_codes[0].text;
  } catch (error) {
    return error;
  }
}
