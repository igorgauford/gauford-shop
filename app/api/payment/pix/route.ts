import { sendMessage } from "@/lib/telegram";
import { NextResponse } from "next/server";
import fs from "fs";

import { db } from "@/lib/db";

const INVALID_BODY_MESSAGE = "Invalid body";

export async function POST(request: Request) {
  let body;

  try {
    body = await request.json();
  } catch (error) {
    return NextResponse.json(
      { message: INVALID_BODY_MESSAGE },
      { status: 400 },
    );
  }

  // const auth = new URL(request.url).searchParams.get("auth");

  // if (auth !== process.env.PAGSEGURO_CALLBACK_QUERY_TOKEN) {
  //   return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  // }

  try {
    const transaction = await db.kakeleCoinTransaction.update({
      where: {
        status: "PENDING",
        payment_id: body.id,
      },
      data: {
        status: "PAID",
      },
    });

    if (!transaction) {
      console.log("Transaction not found", body.id);

      return NextResponse.json(
        { message: "Transaction not found" },
        { status: 404 },
      );
    }

    const charges = body.charges[0];

    if (!charges) {
      console.log("Charges not found", body);

      return NextResponse.json(
        { message: "Charges not found" },
        { status: 404 },
      );
    }

    if (body.items[0].name !== "Kakele Coins") {
      console.log("Not a Valid product payment", body.items[0].name);

      return NextResponse.json(
        { message: "Not a Valid product payment" },
        { status: 400 },
      );
    }

    const paymentMethodLabels: Record<string, string> = {
      PIX: "Pix",
      CREDIT_CARD: "Cartão de crédito",
      DEBIT_CARD: "Cartão de débito",
      BOLETO: "Boleto",
    };

    const paymentMethod =
      paymentMethodLabels[charges.payment_method?.type] ??
      charges.payment_method?.type ??
      "—";

    const paidFormatted = (
      (charges.amount?.summary?.paid ?? 0) / 100
    ).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const string = `🛒 Nova compra paga!

Produto: ${transaction.product_name ?? "—"}
Quantidade: ${body.items[0].quantity ?? 1} pacote(s) — ${
      transaction.product_amount ?? "—"
    } coins
Valor pago: ${paidFormatted}
Forma de pagamento: ${paymentMethod}
Status: ${charges.status ?? "—"}

Comprador:
Nickname: ${transaction.buyer_nickname ?? "—"}
Servidor: ${transaction.buyer_server ?? "—"}
E-mail: ${transaction.buyer_email ?? "—"}
Telefone: ${transaction.buyer_phone ?? "—"}

Pagamento: ${body.id ?? "—"}`;

    await sendMessage(string, process.env.TELEGRAM_BOT_CHAT_ID as string);

    fs.writeFileSync(
      `./data/payments/pix/${body.id}.json`,
      JSON.stringify(body, null, 2),
    );

    return NextResponse.json({ message: "OK" }, { status: 200 });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
