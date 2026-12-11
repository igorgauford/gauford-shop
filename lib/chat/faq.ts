// Base de conhecimento do assistente da loja.
// As respostas seguem as políticas publicadas nas páginas /entrega,
// /trocas, /suporte e /contato do site — nada é inventado aqui.

export interface FaqAction {
  label: string;
  href: string;
}

export interface FaqEntry {
  id: string;
  chip: string;
  keywords: string[];
  answer: string;
  actions?: FaqAction[];
}

export const SUPPORT_ACTIONS: FaqAction[] = [
  { label: "Abrir chamado no suporte", href: "/suporte" },
  { label: "Enviar e-mail", href: "mailto:suporte@gauford.com.br" },
];

export const FAQ: FaqEntry[] = [
  {
    id: "comprar",
    chip: "Como compro?",
    keywords: [
      "como compro",
      "como comprar",
      "comprar",
      "compra",
      "finalizar",
      "fazer um pedido",
      "fazer pedido",
    ],
    answer:
      "É simples: escolha o produto na Loja e clique em Comprar. Pra finalizar, você precisa estar logado com o cadastro completo e um endereço salvo. Assim que o pagamento é confirmado, o pedido entra em processamento e você acompanha tudo em Meus pedidos.",
    actions: [
      { label: "Ver a loja", href: "/loja" },
      { label: "Meus pedidos", href: "/meus-pedidos" },
    ],
  },
  {
    id: "pagamento",
    chip: "Formas de pagamento",
    keywords: [
      "pagamento",
      "pagar",
      "pix",
      "cartao",
      "credito",
      "boleto",
      "parcela",
      "parcelar",
      "pagbank",
      "forma de pagamento",
      "formas de pagamento",
    ],
    answer:
      "Na loja, o pagamento é por Pix pelo PagBank, com confirmação rápida. Na página de Coins, valem as formas mostradas lá no momento da compra.",
    actions: [{ label: "Ver a loja", href: "/loja" }],
  },
  {
    id: "prazo",
    chip: "Prazo de entrega",
    keywords: [
      "prazo",
      "demora",
      "quanto tempo",
      "quando chega",
      "chega quando",
      "dias",
      "entrega",
    ],
    answer:
      "Cada produto mostra o prazo estimado na própria página. O prazo conta a partir da confirmação do pagamento e é uma estimativa do fornecedor e da transportadora — pode variar em feriados e períodos de grande demanda.",
    actions: [{ label: "Política de entrega", href: "/entrega" }],
  },
  {
    id: "frete",
    chip: "Frete",
    keywords: ["frete", "custo de entrega", "valor do frete", "envio"],
    answer:
      "Hoje o custo de entrega já está embutido no preço do produto: você não paga frete separado no checkout.",
  },
  {
    id: "rastreio",
    chip: "Rastrear meu pedido",
    keywords: [
      "rastre",
      "rastreio",
      "acompanhar",
      "onde esta",
      "onde está",
      "transportadora",
      "correios",
      "codigo de rastreio",
      "código de rastreio",
      "meu pedido",
      "situacao do pedido",
      "status do pedido",
    ],
    answer:
      "Quando o pedido é despachado, a transportadora e o código de rastreio aparecem em Meus pedidos, na sua conta. É só usar o código no site da transportadora pra acompanhar o trajeto.",
    actions: [{ label: "Meus pedidos", href: "/meus-pedidos" }],
  },
  {
    id: "atraso",
    chip: "Pedido atrasado",
    keywords: [
      "atraso",
      "atrasado",
      "atrasada",
      "nao chegou",
      "não chegou",
      "extravio",
      "problema na entrega",
      "sumiu",
    ],
    answer:
      "Se o prazo passar e o pedido não chegar, abre um chamado na página de Suporte com o código do pedido (começa com GF-). A gente verifica com o fornecedor e a transportadora e, se o produto não for entregue, você escolhe entre reposição, crédito na loja ou reembolso.",
    actions: SUPPORT_ACTIONS,
  },
  {
    id: "troca",
    chip: "Troca e devolução",
    keywords: [
      "troca",
      "trocar",
      "devolucao",
      "devolução",
      "devolver",
      "arrepend",
      "defeito",
      "quebrado",
      "avariado",
      "veio errado",
      "diferente",
      "danificado",
    ],
    answer:
      "Você tem até 7 dias corridos depois do recebimento pra desistir da compra (produto sem uso e na embalagem original), com reembolso integral. Se o produto chegar com defeito ou diferente do anúncio, você escolhe entre a troca por outro igual, o crédito na loja ou o reembolso. É só abrir um chamado no Suporte com o código do pedido.",
    actions: [
      { label: "Política de trocas", href: "/trocas" },
      { label: "Abrir chamado", href: "/suporte" },
    ],
  },
  {
    id: "reembolso",
    chip: "Cancelar ou reembolso",
    keywords: [
      "cancelar",
      "cancelamento",
      "reembolso",
      "estorno",
      "dinheiro de volta",
      "quero cancelar",
    ],
    answer:
      "Pedido pago e ainda não despachado pode ser cancelado com reembolso integral — é só pedir pelo Suporte. Os reembolsos aprovados são feitos pelo PagBank, pelo mesmo meio de pagamento da compra, e o prazo de estorno segue as regras do PagBank e do seu banco.",
    actions: SUPPORT_ACTIONS,
  },
  {
    id: "coins",
    chip: "Kakele Coins",
    keywords: ["coins", "coin", "kakele", "moeda do jogo", "moedas"],
    answer:
      "As Kakele Coins são um produto digital: a entrega é feita dentro do jogo, conforme as instruções da página de Coins, após a confirmação do pagamento. Coins já creditadas na conta do jogo não podem ser devolvidas; se não forem entregues por erro nosso, você escolhe entre o reembolso integral ou o crédito refeito.",
    actions: [{ label: "Página de Coins", href: "/coins" }],
  },
  {
    id: "conta",
    chip: "Precisa de conta?",
    keywords: [
      "conta",
      "cadastro",
      "cadastrar",
      "registrar",
      "cpf",
      "precisa de conta",
      "criar conta",
    ],
    answer:
      "Precisa sim: pra comprar, o checkout pede login com o cadastro completo (CPF, data de nascimento, telefone e pergunta secreta) e um endereço de entrega salvo. É rapidinho e fica salvo pras próximas compras.",
    actions: [{ label: "Minha conta", href: "/minha-conta" }],
  },
  {
    id: "senha",
    chip: "Esqueci minha senha",
    keywords: [
      "senha",
      "esqueci",
      "recuperar senha",
      "redefinir",
      "nao consigo entrar",
      "não consigo entrar",
      "acesso",
    ],
    answer:
      "Na página de recuperação você redefine a senha usando seu CPF, sua data de nascimento e a resposta da pergunta secreta do cadastro.",
    actions: [{ label: "Recuperar senha", href: "/recuperar-senha" }],
  },
  {
    id: "suporte",
    chip: "Falar com suporte",
    keywords: [
      "suporte",
      "humano",
      "atendente",
      "pessoa",
      "contato",
      "email",
      "e-mail",
      "telefone",
      "whatsapp",
      "falar com",
      "ajuda",
      "atendimento",
      "horario",
      "horário",
    ],
    answer:
      "O atendimento responde em dias úteis, normalmente no mesmo dia. O jeito mais rápido é abrir um chamado na página de Suporte informando o código do pedido (começa com GF-). Se preferir, escreve pra suporte@gauford.com.br.",
    actions: SUPPORT_ACTIONS,
  },
];

export const GREETING_ANSWER =
  "Olá! Sou o assistente da Gauford Shop. Posso te ajudar com pagamentos, prazos de entrega, rastreio, trocas, Kakele Coins e mais. Toque numa opção abaixo ou escreva sua dúvida.";

export const FALLBACK_ANSWER =
  "Essa eu não consigo responder por aqui. Mas o suporte resolve pra você: abre um chamado na página de Suporte ou escreve pra suporte@gauford.com.br — o atendimento responde em dias úteis, normalmente no mesmo dia.";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const GREETINGS = [
  "oi",
  "ola",
  "eae",
  "opa",
  "hey",
  "bom dia",
  "boa tarde",
  "boa noite",
];

export function isGreeting(message: string): boolean {
  const m = normalize(message).trim();
  if (m.length > 20) return false;
  return GREETINGS.some((g) => m === g || m.startsWith(g + " ") || m.startsWith(g + "!"));
}

export function matchFaq(message: string): FaqEntry | null {
  const m = normalize(message);
  let best: FaqEntry | null = null;
  let bestScore = 0;
  for (const entry of FAQ) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (m.includes(normalize(kw))) {
        // Frases valem mais que palavras soltas.
        score += kw.includes(" ") ? 3 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return bestScore > 0 ? best : null;
}
