/**
 * Mensagem de "compra pronta no fornecedor" enviada ao lojista no
 * Telegram quando uma venda é paga: tudo o que ele precisa para
 * finalizar a compra no fornecedor em um toque — itens, link direto
 * do anúncio, endereço de entrega do cliente e custo previsto.
 * A compra em si é sempre finalizada pelo lojista, logado na conta
 * dele; nenhum robô opera checkout de marketplace.
 */

export interface FulfillmentItem {
  qty: number;
  title: string;
  variantLabel?: string | null;
  colorLabel?: string | null;
  sourceUrl: string | null;
  supplierName: string | null;
}

export interface FulfillmentOrder {
  code: string;
  customerName: string;
  customerPhone: string | null;
  addressStreet: string;
  addressNumber: string;
  addressExtra: string | null;
  addressDistrict: string | null;
  addressCity: string;
  addressState: string;
  addressZip: string;
  items: FulfillmentItem[];
}

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export function buildSupplierPurchaseMessage(
  order: FulfillmentOrder,
  receivedCents: number,
  expectedSupplierCostCents: number,
  adminOrdersUrl: string,
): string {
  const lines: string[] = [
    "🛒 Nova venda paga na Gauford Shop!",
    `Pedido: ${order.code}`,
    `Valor recebido: ${brl(receivedCents)}`,
    `Custo previsto no fornecedor: ${brl(expectedSupplierCostCents)}`,
    "",
    "📦 Comprar no fornecedor:",
  ];
  for (const item of order.items) {
    lines.push(
      `• ${item.qty}× ${item.title}${item.variantLabel ? ` — Tamanho: ${item.variantLabel}` : ""}${item.colorLabel ? ` — Cor: ${item.colorLabel}` : ""}`,
    );
    if (item.supplierName) lines.push(`  Fornecedor: ${item.supplierName}`);
    lines.push(
      item.sourceUrl
        ? `  👉 ${item.sourceUrl}`
        : "  (link do anúncio não cadastrado — veja no painel)",
    );
  }
  lines.push(
    "",
    "🚚 Entregar para o cliente:",
    order.customerName,
    `${order.addressStreet}, ${order.addressNumber}${order.addressExtra ? ` — ${order.addressExtra}` : ""}`,
    `${order.addressDistrict ? `${order.addressDistrict} — ` : ""}${order.addressCity}/${order.addressState} · CEP ${order.addressZip}`,
  );
  if (order.customerPhone) lines.push(`Telefone: ${order.customerPhone}`);
  lines.push(
    "",
    "Finalize a compra no link acima com este endereço de entrega e,",
    `depois, registre a compra e o rastreio no painel: ${adminOrdersUrl}`,
  );
  return lines.join("\n");
}
