"use server";

export async function getProducts() {
  const response = await fetch(
    process.env.NEXT_PUBLIC_WEBSITE_URL + "api/products/kakele-coin",
    {
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `${process.env.WEBSITE_API_KEY}`,
      },
    },
  );

  try {
    const data = await response.json();

    return data;
  } catch (error) {
    return null;
  }
}
