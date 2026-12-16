import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import {
  FAQ,
  FALLBACK_ANSWER,
  GAU_GREETING_REPLY,
  SUPPORT_ACTIONS,
  isGreeting,
  matchFaq,
  matchSmallTalk,
  type FaqAction,
} from "@/lib/chat/faq";
import { pixPriceCents } from "@/lib/checkout/pix-discount";

export const dynamic = "force-dynamic";

// Chat do Gau, o coala da Gauford Shop.
// Ordem de resposta (nunca inventa nada):
// 1) saudacao -> mensagem do Gau;
// 2) duvida de politica conhecida -> resposta oficial do FAQ;
// 3) com GEMINI_API_KEY configurada -> IA de verdade (Gemini), aterrada nas
//    politicas do FAQ e nos produtos reais encontrados no catalogo;
// 4) sem chave -> busca de produtos no catalogo pelos termos da mensagem;
// 5) nada encontrado -> encaminha pro suporte humano.

const STOPWORDS = new Set([
  "quero", "queria", "procuro", "procurando", "busco", "buscar", "tem", "ter",
  "voce", "voces", "algum", "alguma", "uns", "umas", "para", "pra", "com",
  "sem", "que", "qual", "quais", "quanto", "custa", "preco", "valor", "achar",
  "acha", "mostra", "mostrar", "vende", "vender", "comprar", "compra", "ola",
  "gau", "coala", "site", "loja", "produto", "produtos", "opcao", "opcoes",
]);

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function termsOf(message: string): string[] {
  const norm = message
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return Array.from(new Set(norm.split(/[^a-z0-9]+/).filter(Boolean)))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
    .slice(0, 6);
}

interface FoundProduct {
  id: number;
  title: string;
  salePriceCents: number;
}

async function searchProducts(message: string): Promise<FoundProduct[]> {
  const terms = termsOf(message);
  if (terms.length === 0) return [];
  const products = await db.marketplaceProduct.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, title: true, salePriceCents: true },
    take: 500,
  });
  const scored = products
    .map((p) => {
      const words = p.title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
      // Termo curto (<=4 letras) so vale como palavra inteira — senao
      // "mora" casaria com "morango". Termo longo aceita prefixo da palavra.
      const hits = terms.filter((t) =>
        words.some((w) => w === t || (t.length >= 5 && w.startsWith(t))),
      ).length;
      return { p, hits };
    })
    .filter((s) => s.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.p.salePriceCents - b.p.salePriceCents);
  return scored.slice(0, 5).map((s) => s.p);
}

function productAnswer(products: FoundProduct[]): {
  text: string;
  actions: FaqAction[];
} {
  const lines = products
    .slice(0, 3)
    .map(
      (p) =>
        `• ${p.title} — ${brl(p.salePriceCents)} (${brl(pixPriceCents(p.salePriceCents))} no Pix)`,
    );
  return {
    text: `Achei essas opções pra você:\n${lines.join("\n")}\nÉ só tocar num produto pra ver os detalhes. Quer que eu procure outra coisa?`,
    actions: products
      .slice(0, 3)
      .map((p) => ({ label: "Ver produto", href: `/loja/${p.id}` })),
  };
}

const SYSTEM_PROMPT = `Você é o Gau, o coala mascote da Gauford Shop (gauford.com.br), uma loja online brasileira. Converse em português brasileiro como uma pessoa simpática e natural: entenda gírias e jeitos informais de falar ("iae", "eae", "fala aí", "beleza?"), responda à conversa fiada com leveza e bom humor, e ajude de verdade. Respostas curtas (no máximo 4 frases), sem soar robótico e sem repetir a mesma abertura.

Para perguntas sobre políticas da loja (pagamento, prazo, frete, rastreio, troca, reembolso, conta), responda EXATAMENTE conforme o CONTEXTO abaixo — não resuma de um jeito que mude o sentido e não acrescente nada que não esteja lá.

REGRAS INEGOCIÁVEIS:
- Só afirme preços, prazos e produtos que estejam no CONTEXTO abaixo. Nunca invente produto, preço, desconto ou prazo.
- Pagamento: Pix (5% de desconto sobre o valor dos produtos), cartão de crédito em até 12x, boleto ou criptomoedas, pelos gateways oficiais PagBank, Mercado Pago e NOWPayments. Frete grátis (já incluído no preço).
- Para acompanhar um pedido, oriente o cliente a abrir "Meus pedidos" na conta dele. Você NÃO tem acesso a pedidos de ninguém.
- Se a dúvida não estiver no contexto, ou for reclamação/caso específico, encaminhe para o suporte humano: página /suporte ou e-mail suporte@gauford.com.br.
- Nunca peça senha, CPF, dados de cartão ou qualquer dado pessoal.
- Quando indicar um produto do contexto, cite o nome, o preço e o link dele.`;

async function askGemini(
  message: string,
  history: { from: string; text: string }[],
  products: FoundProduct[],
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const policies = FAQ.map((f) => `- ${f.chip}: ${f.answer}`).join("\n");
  const catalog = products.length
    ? products
        .map(
          (p) =>
            `- ${p.title} | ${brl(p.salePriceCents)} (${brl(pixPriceCents(p.salePriceCents))} no Pix) | https://gauford.com.br/loja/${p.id}`,
        )
        .join("\n")
    : "(nenhum produto do catálogo combinou com a mensagem)";
  const context = `POLÍTICAS DA LOJA:\n${policies}\n\nPRODUTOS REAIS ENCONTRADOS PARA ESTA CONVERSA:\n${catalog}`;
  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.from === "user" ? "user" : "model",
      parts: [{ text: h.text.slice(0, 500) }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: `${SYSTEM_PROMPT}\n\nCONTEXTO:\n${context}` }],
          },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
        }),
        signal: AbortSignal.timeout(25000),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join("")
      .trim();
    return text ? text.slice(0, 1200) : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let body: { message?: unknown; history?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const message = String(body.message ?? "").trim().slice(0, 500);
  if (!message) {
    return NextResponse.json({ error: "empty" }, { status: 400 });
  }
  const history = Array.isArray(body.history)
    ? (body.history as { from: string; text: string }[]).filter(
        (h) => h && typeof h.text === "string",
      )
    : [];

  // 1) Saudacao e conversa fiada: resposta imediata, como gente.
  if (isGreeting(message)) {
    return NextResponse.json({ text: GAU_GREETING_REPLY });
  }
  const smallTalk = matchSmallTalk(message);
  if (smallTalk) {
    return NextResponse.json({ text: smallTalk });
  }

  const products = await searchProducts(message).catch(() => []);

  // 2) IA de verdade (quando a chave esta configurada): conversa fluida,
  // aterrada nas politicas oficiais e nos produtos reais acima.
  const aiText = await askGemini(message, history, products);
  if (aiText) {
    return NextResponse.json({
      text: aiText,
      actions:
        products.length > 0
          ? products
              .slice(0, 3)
              .map((p) => ({ label: "Ver produto", href: `/loja/${p.id}` }))
          : undefined,
    });
  }

  // 3) Sem IA disponivel: politica conhecida sai com a resposta oficial.
  const hit = matchFaq(message);
  if (hit) {
    return NextResponse.json({ text: hit.answer, actions: hit.actions });
  }

  // 4) Busca de produtos e, por fim, o suporte humano.
  if (products.length > 0) {
    const ans = productAnswer(products);
    return NextResponse.json(ans);
  }

  return NextResponse.json({ text: FALLBACK_ANSWER, actions: SUPPORT_ACTIONS });
}
