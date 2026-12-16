import InstitutionalPage from "@/components/shop/InstitutionalPage";

export const dynamic = "force-dynamic";

export default function PrivacidadePage() {
  return (
    <InstitutionalPage title="Política de privacidade">
      <p>
        Esta política explica quais dados a Gauford Shop coleta, para
        quê, e quais são os seus direitos, conforme a Lei Geral de Proteção de
        Dados (LGPD — Lei nº 13.709/2018).
      </p>
      <h2>Dados que coletamos</h2>
      <ul>
        <li>
          Cadastro: nome, e-mail, celular, CPF, data de nascimento e senha.
          O CPF fica guardado <strong>criptografado</strong> e a senha, com
          hash — nunca em texto puro.
        </li>
        <li>
          Segurança da conta: a resposta da sua pergunta secreta (guardada
          com hash, como a senha) e os registros de tentativas de
          recuperação, usados para evitar abuso.
        </li>
        <li>
          Login com Google (opcional): se você vincular sua conta Google,
          guardamos o identificador da conta e o e-mail dela, apenas para
          reconhecer você no acesso. Nunca juntamos contas automaticamente
          pelo e-mail.
        </li>
        <li>
          Compra: endereço de entrega e dados do pedido, necessários para
          processar o pagamento e entregar.
        </li>
        <li>Atendimento: mensagens que você envia nos chamados de suporte.</li>
        <li>
          Navegação e cookies: usamos cookies estritamente necessários para
          manter você conectado, guardar seu carrinho e proteger a loja.
          Cookies adicionais (preferências, estatísticas e marketing) só são
          ativados com o seu consentimento, que fica registrado com data e
          versão do aviso e pode ser consultado, alterado ou revogado a
          qualquer momento em “Configurações de cookies”, no rodapé. Com o
          seu consentimento, usamos ferramentas de medição e publicidade dos
          parceiros oficiais (Google, Meta e TikTok) apenas para estatísticas
          e campanhas da própria loja — sem vender seus dados.
        </li>
      </ul>
      <h2>Para que usamos</h2>
      <ul>
        <li>Criar e proteger sua conta, e permitir recuperar o acesso.</li>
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
          PagBank, Mercado Pago e NOWPayments: processam o pagamento (recebem
          os dados necessários à cobrança). Os dados do cartão vão direto ao
          gateway de pagamento — não passam nem ficam guardados na loja.
        </li>
        <li>
          Fornecedor e transportadora do produto: recebem nome, endereço e
          telefone para preparar e entregar o seu pedido.
        </li>
        <li>
          Google: apenas se você usar o login com Google, para confirmar sua
          identidade.
        </li>
        <li>
          Twilio: apenas se você pedir um código de recuperação por SMS, para
          enviar o código ao seu celular cadastrado.
        </li>
      </ul>
      <h2>Por quanto tempo guardamos</h2>
      <p>
        Os dados de cadastro ficam enquanto sua conta existir. Os dados de
        pedidos são mantidos pelo prazo exigido pela legislação fiscal e de
        defesa do consumidor. Você pode pedir a exclusão da conta e dos dados
        a qualquer momento, respeitados os prazos legais de guarda.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir a confirmação, o acesso, a correção e a exclusão dos
        seus dados pessoais, além da revogação de consentimentos. É só abrir um
        chamado na página de Atendimento ou escrever para
        suporte@gauford.com.br. Respondemos dentro dos prazos da LGPD.
      </p>
      <h2>Segurança</h2>
      <ul>
        <li>CPF criptografado (AES-256) com impressão digital separada, que permite evitar cadastros duplicados sem expor o número.</li>
        <li>Senhas e respostas secretas com hash forte (scrypt).</li>
        <li>Trocar a senha encerra as sessões abertas em outros aparelhos.</li>
        <li>Recuperação de conta com limite de tentativas e códigos de uso único.</li>
        <li>Credenciais de fornecedores criptografadas e dados financeiros da loja restritos ao painel administrativo.</li>
      </ul>
    </InstitutionalPage>
  );
}
