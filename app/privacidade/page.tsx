import InstitutionalPage from "@/components/shop/InstitutionalPage";

export const dynamic = "force-dynamic";

export default function PrivacidadePage() {
  return (
    <InstitutionalPage title="Política de privacidade">
      <p>
        Esta política explica quais dados a Gauford Gaming Shop coleta, para
        quê, e quais são os seus direitos, conforme a Lei Geral de Proteção de
        Dados (LGPD — Lei nº 13.709/2018).
      </p>
      <h2>Dados que coletamos</h2>
      <ul>
        <li>Cadastro: nome, e-mail, telefone e senha (guardada criptografada).</li>
        <li>
          Compra: CPF e endereço de entrega, necessários para emitir o
          pagamento e entregar o pedido.
        </li>
        <li>Atendimento: mensagens que você envia nos chamados de suporte.</li>
        <li>
          Navegação: apenas o cookie de sessão, para manter você conectado.
          Não usamos cookies de publicidade.
        </li>
      </ul>
      <h2>Para que usamos</h2>
      <ul>
        <li>Processar pagamentos e entregar pedidos.</li>
        <li>Enviar atualizações do pedido e responder ao atendimento.</li>
        <li>Prevenir fraude e cumprir obrigações legais e fiscais.</li>
      </ul>
      <p>
        Não vendemos seus dados e não os usamos para publicidade de terceiros.
      </p>
      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>
          PagBank: processa o pagamento (recebe os dados necessários à
          cobrança).
        </li>
        <li>
          Fornecedor e transportadora do produto: recebem nome e endereço para
          preparar e entregar o seu pedido.
        </li>
      </ul>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir a confirmação, o acesso, a correção e a exclusão dos
        seus dados pessoais, além da revogação de consentimentos. É só abrir um
        chamado na página de Atendimento ou escrever para
        igorgauford@gmail.com. Respondemos dentro dos prazos da LGPD.
      </p>
      <h2>Segurança</h2>
      <p>
        Senhas são armazenadas com hash, as credenciais dos fornecedores são
        criptografadas, e os dados financeiros da loja (custos, margens e
        lucros) ficam restritos ao painel administrativo e nunca aparecem nas
        páginas públicas.
      </p>
    </InstitutionalPage>
  );
}
