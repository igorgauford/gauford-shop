import type { MetadataRoute } from "next";

// Anti-robôs: robôs de IA e raspadores conhecidos são bloqueados no
// robots.txt inteiro; robôs de busca legítimos (Google, Bing) seguem
// liberados nas páginas públicas — a loja precisa deles pro Google
// Shopping — mas fora das áreas privadas/administrativas.
const PRIVATE_PATHS = [
  "/admin",
  "/api/",
  "/checkout",
  "/carrinho",
  "/minha-conta",
  "/meus-pedidos",
  "/recuperar-senha",
];

const BLOCKED_BOTS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "anthropic-ai",
  "CCBot",
  "Google-Extended",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "FacebookBot",
  "PerplexityBot",
  "cohere-ai",
  "Diffbot",
  "ImagesiftBot",
  "Omgilibot",
  "YouBot",
  "Scrapy",
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "BLEXBot",
  "serpstatbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      ...BLOCKED_BOTS.map((userAgent) => ({
        userAgent,
        disallow: "/",
      })),
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
    ],
  };
}
