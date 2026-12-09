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

    const string = `Novo pagamento: ${body.id}\nProduto: ${
      body.items[0].name
    } - ${body.items[0].unit_amount}x\nValor: ${charges.amount.value / 100} ${
      charges.amount.currency
    }\nStatus: ${charges.status} (${charges.amount.summary.paid}/${
      charges.amount.summary.total
    })\n\n${
      body.items[0].name === "Kakele Coins"
        ? `Nickname: ${transaction.buyer_nickname}\nServer: ${transaction.buyer_server}\nNúmero: ${transaction.buyer_phone}`
        : ""
    }`;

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
