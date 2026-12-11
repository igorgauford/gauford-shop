import InstitutionalPage from "@/components/shop/InstitutionalPage";

export const dynamic = "force-dynamic";

export default function EntregaPage() {
  return (
    <InstitutionalPage title="Política de entrega">
      <h2>Como funciona</h2>
      <p>
        Os produtos da loja são fornecidos por parceiros selecionados. Quando o
        PagBank confirma o seu pagamento, o pedido entra em processamento: a
        gente encomenda o produto ao fornecedor, que prepara e despacha para o
        endereço informado na compra.
      </p>
      <h2>Prazos</h2>
      <p>
        Cada produto mostra o prazo estimado na própria página, contado em dias
        a partir da confirmação do pagamento. O prazo é uma estimativa do
        fornecedor e da transportadora e pode variar em feriados e períodos de
        grande demanda.
      </p>
      <h2>Frete</h2>
      <p>
        Frete grátis! O custo de entrega já está incluído no preço do produto:
        você não paga nada de frete no checkout.
      </p>
      <h2>Rastreamento</h2>
      <p>
        Assim que o pedido é despachado, a transportadora e o código de
        rastreio aparecem em Meus pedidos, na sua conta. Use o código no site
        da transportadora para acompanhar o trajeto.
      </p>
      <h2>Atrasos e problemas na entrega</h2>
      <p>
        Se o prazo passar e o pedido não chegar, ou se a entrega tiver qualquer
        problema, abra um chamado na página de Atendimento com o código do
        pedido. A gente verifica com o fornecedor e a transportadora e, se o
        produto não for entregue, você escolhe entre reposição, crédito na loja
        ou reembolso.
      </p>
    </InstitutionalPage>
  );
}
