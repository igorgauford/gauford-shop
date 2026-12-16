import InstitutionalPage from "@/components/shop/InstitutionalPage";

export const dynamic = "force-dynamic";

export default function TermosPage() {
  return (
    <InstitutionalPage title="Termos de uso">
      <p>
        Ao comprar na Gauford Shop, você concorda com estes termos. Leia
        com atenção — eles explicam como a loja funciona.
      </p>
      <h2>1. A loja</h2>
      <p>
        A Gauford Shop vende produtos de fornecedores
        parceiros selecionados. Cada produto mostra preço, disponibilidade e
        prazo estimado de entrega antes da compra.
      </p>
      <h2>2. Preços e disponibilidade</h2>
      <p>
        Os preços são os exibidos na página do produto no momento da compra e
        podem mudar sem aviso quando o fornecedor reajusta. Se um produto ficar
        indisponível no fornecedor depois da sua compra, você escolhe entre
        crédito na loja ou reembolso integral.
      </p>
      <h2>3. Pagamento</h2>
      <p>
        O pagamento é processado pelos gateways oficiais PagBank, Mercado
        Pago e NOWPayments. Na loja, aceitamos Pix, cartão de crédito, boleto
        e criptomoedas: o pedido
        só entra em processamento após a confirmação do pagamento pelo gateway.
        Um Pix gerado e não pago dentro do prazo é cancelado automaticamente,
        sem nenhuma cobrança.
      </p>
      <h2>4. Pedidos e entrega</h2>
      <p>
        O prazo de entrega de cada produto conta a partir da confirmação do
        pagamento. O código de rastreio aparece em Meus pedidos quando o pedido
        é despachado. Detalhes na Política de entrega.
      </p>
      <h2>5. Trocas, devoluções e reembolsos</h2>
      <p>
        Valem as regras da página Trocas e devoluções, que seguem o Código de
        Defesa do Consumidor (incluindo o prazo de 7 dias para compras feitas
        pela internet).
      </p>
      <h2>6. Conta do cliente</h2>
      <p>
        Você é responsável pelas informações do seu cadastro e pela guarda da
        sua senha. Compras feitas na sua conta são consideradas feitas por
        você.
      </p>
      <h2>7. Alterações destes termos</h2>
      <p>
        Estes termos podem ser atualizados; a versão que vale é a publicada
        nesta página na data da compra.
      </p>
    </InstitutionalPage>
  );
}
