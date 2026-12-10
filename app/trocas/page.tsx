import InstitutionalPage from "@/components/shop/InstitutionalPage";

export const dynamic = "force-dynamic";

export default function TrocasPage() {
  return (
    <InstitutionalPage title="Trocas e devoluções">
      <h2>Desistência (7 dias)</h2>
      <p>
        Comprou pela internet e se arrependeu? Você tem até 7 dias corridos
        depois do recebimento para desistir da compra, conforme o artigo 49 do
        Código de Defesa do Consumidor. O produto deve estar sem uso e na
        embalagem original. O reembolso é integral.
      </p>
      <h2>Produto com defeito ou diferente do anúncio</h2>
      <p>
        Se o produto chegar com defeito, avariado ou diferente do que foi
        anunciado, você pode escolher entre a troca por outro igual, o crédito
        na loja ou o reembolso. Guarde fotos/vídeo do problema — isso agiliza a
        verificação com o fornecedor.
      </p>
      <h2>Como pedir</h2>
      <p>
        Abra um chamado na página de Atendimento informando o código do pedido
        (começa com GF-) e o motivo. A gente responde com as instruções de
        devolução (quando ela for necessária) e acompanha o caso até o fim.
      </p>
      <h2>Reembolso</h2>
      <p>
        Reembolsos aprovados são feitos pelo PagBank, pelo mesmo meio de
        pagamento da compra, e o prazo de estorno segue as regras do PagBank e
        do seu banco. Pedidos pagos e ainda não despachados podem ser
        cancelados com reembolso integral.
      </p>
      <h2>Produtos digitais (Kakele Coins)</h2>
      <p>
        Coins já creditadas na conta do jogo não podem ser devolvidas. Se as
        coins não forem entregues por erro nosso, você recebe o reembolso
        integral ou o crédito refeito, à sua escolha.
      </p>
    </InstitutionalPage>
  );
}
