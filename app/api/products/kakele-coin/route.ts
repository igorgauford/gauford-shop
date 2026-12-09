import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import * as zod from "zod";

const UNAUTHORIZED_MESSAGE = "Unauthorized - Invalid API key";
const INVALID_BODY_MESSAGE = "Invalid body";
const NO_PRODUCTS_FOUND_MESSAGE = "No products found";

export async function GET(request: Request) {
  const auth = request.headers.get("Authorization");

  if (auth !== process.env.WEBSITE_API_KEY) {
    return NextResponse.json(
      { message: UNAUTHORIZED_MESSAGE },
      { status: 401 },
    );
  }

  const products = await db.kakeleCoinProduct.findMany({
    take: 1,
  });

  if (!products) {
    return NextResponse.json(
      { message: NO_PRODUCTS_FOUND_MESSAGE },
      { status: 404 },
    );
  }

  return NextResponse.json(products[0], { status: 200 });
}

export async function POST(request: Request) {
  const auth = request.headers.get("Authorization");

  if (auth !== process.env.WEBSITE_API_KEY) {
    return NextResponse.json(
      { message: UNAUTHORIZED_MESSAGE },
      { status: 401 },
    );
  }

  const productSchema = zod.object({
    price: zod.number().min(1),
    amount: zod.number().min(1),
    iconURL: zod.string(),
    name: zod.string().min(1),
  });

  try {
    const body = await request.json();
    await productSchema.parse(body);

    const { price, amount, iconURL, name } = body;
    const product = { price, amount, iconURL, name };

    const existingProduct = await db.kakeleCoinProduct.findUnique({
      where: {
        name,
      },
    });

    if (existingProduct) {
      await db.kakeleCoinProduct.update({
        where: {
          id: existingProduct.id,
        },
        data: {
          ...product,
          updatedAt: new Date(),
        },
      });

      return NextResponse.json({ message: "OK" }, { status: 200 });
    }

    await db.kakeleCoinProduct.create({
      data: {
        ...product,
      },
    });

    return NextResponse.json({ message: "OK" }, { status: 200 });
  } catch (error) {
    console.error("Error parsing request body:", error);
    return NextResponse.json(
      { message: INVALID_BODY_MESSAGE, error },
      { status: 400 },
    );
  }
}
