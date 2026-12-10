/** Endereços de entrega do cliente: validação e normalização. */

export interface AddressInput {
  label: string;
  recipientName: string;
  phone: string;
  zip: string;
  street: string;
  number: string;
  extra: string | null;
  district: string | null;
  city: string;
  state: string;
}

export function parseAddressInput(body: Record<string, unknown>): AddressInput | null {
  const str = (v: unknown) => String(v ?? "").trim();
  const zip = str(body.zip).replace(/\D/g, "");
  const state = str(body.state).toUpperCase();
  const input: AddressInput = {
    label: str(body.label) || "Casa",
    recipientName: str(body.recipientName),
    phone: str(body.phone),
    zip,
    street: str(body.street),
    number: str(body.number),
    extra: str(body.extra) || null,
    district: str(body.district) || null,
    city: str(body.city),
    state,
  };
  if (
    input.recipientName.length < 3 ||
    input.phone.replace(/\D/g, "").length < 10 ||
    zip.length !== 8 ||
    input.street.length < 2 ||
    input.number.length < 1 ||
    input.city.length < 2 ||
    !/^[A-Z]{2}$/.test(state)
  ) {
    return null;
  }
  return input;
}

export function formatZip(zip: string): string {
  return zip.length === 8 ? `${zip.slice(0, 5)}-${zip.slice(5)}` : zip;
}
