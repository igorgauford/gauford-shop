import Link from "next/link";

import InstitutionalPage from "@/components/shop/InstitutionalPage";

export const dynamic = "force-dynamic";

export default function ContatoPage() {
  return (
    <InstitutionalPage title="Contato">
      <p>
        Fala com a gente pelo canal que for mais fácil pra você. O atendimento
        responde em dias úteis, normalmente no mesmo dia.
      </p>
      <h2>Atendimento (pedidos, trocas e dúvidas)</h2>
      <p>
        O jeito mais rápido é abrir um chamado na página de{" "}
        <Link href="/suporte" className="font-semibold text-emerald-400 underline">
          Atendimento
        </Link>
        , informando o código do pedido (começa com GF-). Por lá a conversa fica
        registrada e a gente acompanha até resolver.
      </p>
      <h2>E-mail</h2>
      <p>
        <a
          href="mailto:suporte@gauford.com.br"
          className="font-semibold text-emerald-400 underline"
        >
          suporte@gauford.com.br
        </a>
      </p>
      <h2>Instagram</h2>
      <p>
        <a
          href="https://instagram.com/igor_gaufordd"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-emerald-400 underline"
        >
          @igor_gaufordd
        </a>{" "}
        — novidades da loja e bastidores.
      </p>
      <h2>Acompanhe seu pedido</h2>
      <p>
        Situação do pedido e código de rastreio ficam em{" "}
        <Link href="/meus-pedidos" className="font-semibold text-emerald-400 underline">
          Meus pedidos
        </Link>
        , na sua conta.
      </p>
    </InstitutionalPage>
  );
}
