/**
 * Feed de produtos para publicidade (Google Merchant Center, Meta Catalog,
 * TikTok Catalog) — Fase 2 da Central de Marketing.
 *
 * Regras (spec do Igor, 2026-12-11):
 * - Somente produtos ACTIVE e com estoque (stock = 0 fica fora; stock NULL =
 *   estoque não controlado, entra como disponível).
 * - Nunca anunciar produto com margem insuficiente: margem registrada
 *   abaixo de 10% fica fora do feed.
 * - Todo anúncio aponta para a página do produto em gauford.com.br —
 *   nunca para marketplace externo.
 * - Dados reais do catálogo: título, descrição, foto de capa, preço de
 *   venda atual, categoria e marca. Nada é inventado.
 */
import { unstable_cache } from "next/cache";

import { db } from "@/lib/db";
import {
  GOOGLE_FEED_EXCLUDED_SKUS,
  sanitizeDescription,
} from "@/lib/marketing/feed-cleanup";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_WEBSITE_URL || "https://gauford.com.br"
).replace(/\/$/, "");

export const MIN_FEED_MARGIN_PERCENT = 10;

export interface FeedProduct {
  sku: string;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  priceBRL: string; // "123.90"
  availability: "in_stock";
  condition: "new";
  brand: string;
  /** Marca como cadastrada no banco (sem o fallback "Gauford"). */
  brandRaw: string | null;
  categoryName: string;
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function feedProductsQuery(): Promise<FeedProduct[]> {
  const products = await db.marketplaceProduct.findMany({
    where: {
      status: "ACTIVE",
      // stock NULL = estoque não controlado (disponível); stock 0 = fora.
      // (NOT {stock: 0} excluiria os NULLs pela semântica do SQL.)
      OR: [{ stock: null }, { stock: { gt: 0 } }],
      imageUrl: { not: null },
    },
    // So as colunas do feed (2026-12-18, cota do Neon): antes vinha a linha
    // inteira de ~900 produtos — specs, externalProof, variantes, custos.
    select: {
      id: true,
      sku: true,
      title: true,
      description: true,
      imageUrl: true,
      salePriceCents: true,
      brand: true,
      marginPercent: true,
      categoryRef: { select: { name: true } },
    },
    orderBy: { id: "asc" },
  });

  return products
    .filter(
      (p) =>
        p.marginPercent == null ||
        p.marginPercent >= MIN_FEED_MARGIN_PERCENT,
    )
    .map((p) => ({
      sku: p.sku,
      title: p.title,
      // Sem a promessa "com nota fiscal" (ver feed-cleanup.ts).
      description: sanitizeDescription(
        stripHtml(p.description || p.title),
      ).slice(0, 5000),
      link: `${SITE_URL}/loja/${p.id}`,
      imageLink: p.imageUrl as string,
      priceBRL: (p.salePriceCents / 100).toFixed(2),
      availability: "in_stock" as const,
      condition: "new" as const,
      brand: (p.brand || "Gauford").trim(),
      brandRaw: p.brand?.trim() || null,
      categoryName: p.categoryRef?.name || "Loja",
    }));
}

// Cache de 1h (tag "catalog"): Google/Meta/TikTok e qualquer robô batendo
// nos feeds nao repuxam o catalogo do banco a cada visita. Conteudo igual;
// preco/estoque novo entra no feed em ate 1h (o Google ja busca 1x/dia).
export const getFeedProducts = unstable_cache(feedProductsQuery, ["feed-products"], {
  tags: ["catalog"],
  revalidate: 3600,
});

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Google Merchant Center — RSS 2.0 com namespace g:. */
export async function buildGoogleFeedXml(): Promise<string> {
  const items = (await getFeedProducts()).filter(
    (p) => !GOOGLE_FEED_EXCLUDED_SKUS.has(p.sku),
  );
  const body = items
    .map((p) => {
      // Marca: só a do fabricante quando há marca real cadastrada.
      // "Gauford" é a loja, não o fabricante — nesses casos (e quando
      // não há marca cadastrada) omitimos g:brand. O catálogo não tem
      // GTIN nem MPN de nenhum produto, então todo item declara
      // identifier_exists=no (limpeza de 2026-12-16, feed-cleanup.ts).
      const realBrand =
        p.brandRaw && p.brandRaw.toLowerCase() !== "gauford"
          ? p.brandRaw
          : null;
      const brandLine = realBrand
        ? `\n      <g:brand>${xmlEscape(realBrand)}</g:brand>`
        : "";
      return `    <item>
      <g:id>${xmlEscape(p.sku)}</g:id>
      <title>${xmlEscape(p.title)}</title>
      <description>${xmlEscape(p.description)}</description>
      <link>${xmlEscape(p.link)}</link>
      <g:image_link>${xmlEscape(p.imageLink)}</g:image_link>
      <g:price>${p.priceBRL} BRL</g:price>
      <g:availability>${p.availability}</g:availability>
      <g:condition>${p.condition}</g:condition>${brandLine}
      <g:identifier_exists>no</g:identifier_exists>
      <g:shipping>
        <g:country>BR</g:country>
        <g:service>Entrega para todo o Brasil</g:service>
        <g:price>0.00 BRL</g:price>
      </g:shipping>
      <g:google_product_category>${xmlEscape(p.categoryName)}</g:google_product_category>
    </item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Gauford Shop</title>
    <link>${SITE_URL}</link>
    <description>Catálogo de produtos da Gauford Shop</description>
${body}
  </channel>
</rss>
`;
}

function csvCell(s: string): string {
  return `"${s.replace(/"/g, '""')}"`;
}

/** Meta (Facebook/Instagram) Catalog — CSV. */
export async function buildMetaFeedCsv(): Promise<string> {
  const items = await getFeedProducts();
  const header =
    "id,title,description,availability,condition,price,link,image_link,brand,google_product_category";
  const lines = items.map((p) =>
    [
      p.sku,
      p.title,
      p.description,
      p.availability,
      p.condition,
      `${p.priceBRL} BRL`,
      p.link,
      p.imageLink,
      p.brand,
      p.categoryName,
    ]
      .map(csvCell)
      .join(","),
  );
  return [header, ...lines].join("\n") + "\n";
}

/** TikTok Catalog — CSV. */
export async function buildTiktokFeedCsv(): Promise<string> {
  const items = await getFeedProducts();
  const header =
    "sku_id,title,description,availability,condition,price,link,image_link,brand,google_product_category";
  const lines = items.map((p) =>
    [
      p.sku,
      p.title,
      p.description,
      p.availability,
      p.condition,
      `${p.priceBRL} BRL`,
      p.link,
      p.imageLink,
      p.brand,
      p.categoryName,
    ]
      .map(csvCell)
      .join(","),
  );
  return [header, ...lines].join("\n") + "\n";
}

/** Status honesto das plataformas — nada é "conectado" sem conta real. */
export function getPlatformStatus() {
  const metaPixel = !!process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const tiktokPixel = !!process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID;
  const ga4 = !!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const googleAds = !!process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
  return [
    {
      key: "google",
      name: "Google Merchant Center / Google Ads",
      feedUrl: "/feed/google",
      feedFormat: "XML (RSS 2.0)",
      pixel: ga4 || googleAds,
      pixelLabel: "Google Ads (conversão) / GA4",
      status: googleAds
        ? "Feed no ar e tag de conversão do Google Ads configurada (consentimento de marketing) — Merchant Center conectado e campanha em teste"
        : ga4
          ? "Feed pronto e medição configurada — conta do Merchant Center ainda precisa ser conectada pelo responsável"
          : "Feed pronto — aguardando criação da conta no Merchant Center e o ID de medição",
    },
    {
      key: "meta",
      name: "Meta Ads (Facebook / Instagram)",
      feedUrl: "/feed/meta",
      feedFormat: "CSV (catálogo)",
      pixel: metaPixel,
      pixelLabel: "Meta Pixel",
      status: metaPixel
        ? "Feed pronto e pixel configurado — catálogo ainda precisa ser conectado no Gerenciador de Comércio"
        : "Feed pronto — aguardando criação do catálogo no Meta Business e o ID do pixel",
    },
    {
      key: "tiktok",
      name: "TikTok Ads",
      feedUrl: "/feed/tiktok",
      feedFormat: "CSV (catálogo)",
      pixel: tiktokPixel,
      pixelLabel: "TikTok Pixel",
      status: tiktokPixel
        ? "Feed pronto e pixel configurado — catálogo ainda precisa ser conectado no TikTok Ads Manager"
        : "Feed pronto — aguardando criação da conta no TikTok Ads e o ID do pixel",
    },
  ];
}
