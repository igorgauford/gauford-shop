# Gauford Marketplace — Arquitetura atual e plano de implementação

Documento gerado na Etapa 1 (análise do repositório), em 2026-12-09.
Regra do projeto: preservar integralmente o site atual (design, navio, logo,
fluxos) e desenvolver de forma incremental. PagBank é o gateway oficial —
nenhum outro gateway será criado.

## 1. Arquitetura atual (como está no repositório)

- **Stack:** Next.js 14 (App Router) + React + TypeScript, Tailwind + NextUI,
  Framer Motion. Deploy no Render (plano free), banco PostgreSQL no Neon
  (São Paulo) via Prisma.
- **Rotas públicas:** `/` (home com o navio e os menus), `/coins` (vitrine e
  compra de Kakele Coins), `/about`.
- **Rotas de API:** `/api/products/kakele-coin` (catálogo, protegida por
  `WEBSITE_API_KEY`) e `/api/payment/pix` (webhook do PagBank).
- **Banco (Prisma, 2 modelos):** `KakeleCoinProduct` (nome, quantidade de
  coins, preço, ícone) e `KakeleCoinTransaction` (payment_id único, status,
  dados do comprador, produto, valor).
- **Assets públicos:** servidos via `public-assets.zip` descompactado no build
  (`tools/unzip-public.mjs`).
- **Notificações:** bot do Telegram (`lib/telegram`) avisa a cada venda paga.
- **Cripto:** `lib/payment/crypto` é um esboço inativo (retorna null) — não
  está em uso.

## 2. Como o PagBank está integrado hoje

- **Criação do pedido:** server action `createPixOrder`
  (`lib/payment/pagseguro/index.ts`), chamada pelo formulário
  `components/shop/payment/pix/Form.tsx`. Faz POST em
  `https://api.pagseguro.com/orders` com o token de produção
  (`PAGSEGURO_TOKEN`), gera o QR Code Pix, grava a transação como `PENDING`
  com `payment_id` = ID do pedido no PagBank e devolve o código copia-e-cola.
- **Webhook:** `POST /api/payment/pix` recebe a notificação, marca a transação
  como `PAID`, grava um JSON local e envia a mensagem ao Telegram.
- **Variáveis existentes:** `PAGSEGURO_TOKEN`, `PAGSEGURO_CALLBACK_QUERY_TOKEN`,
  `PAGSEGURO_SANDBOX_TOKEN` (sandbox ainda não utilizado pelo código).

### Lacunas encontradas (a corrigir na Etapa 4, primeiro em sandbox)

1. A validação de autenticidade do webhook (token na URL de callback) está
   **comentada** no código — hoje qualquer POST com um `payment_id` válido
   marca a transação como paga.
2. O webhook **confia no corpo da notificação** e não reconsulta o status real
   do pedido na API do PagBank antes de marcar `PAID`.
3. `reference_id` é fixo (`ex-00001`) em todos os pedidos — não há vínculo
   formal entre o pedido PagBank e um pedido interno da Gauford.
4. Não há registro de taxas, valor líquido, charge ID, nem funções de
   cancelamento/reembolso ou conciliação.
5. O payload de itens usa `unit_amount` com a quantidade de coins (o total
   cobrado vem do `qr_codes.amount`) — inconsistência a corrigir com testes.
6. Somente Pix está implementado; cartão e boleto usam a mesma API de pedidos
   do PagBank e serão adicionados pela mesma integração (cartão sempre com os
   dados criptografados pelo PagBank — nunca dados crus no servidor).

## 3. Modelo de dados novo (Etapa 2, sem tocar nos modelos atuais)

- `Supplier` — fornecedor: nome, tipo de integração, credenciais (criptografadas),
  endpoints, ativo/inativo, última sincronização, último erro, regras próprias.
- `MarketplaceProduct` — produto da loja: SKU, fornecedor, ID/URL de origem,
  título/descrição próprios, preço de custo, preço de venda, margem,
  disponibilidade, prazo estimado, status (ativo/pausado), categoria.
- `PriceHistory` — histórico de custo/venda e motivo de cada alteração.
- `Order` / `OrderItem` — pedido interno do cliente: itens, endereço de
  entrega, frete, total, status interno, status do fornecedor, rastreio.
- `Payment` — vínculo pedido ↔ PagBank: order ID, charge ID, método, status
  (pendente/autorizado/pago/reembolsado/contestado), bruto, taxas, líquido,
  `reference_id` = ID do pedido interno (idempotência).
- `SyncLog` / `IntegrationEvent` — logs de sincronização, erros e auditoria.
- `AdminUser` — acesso ao painel (login + senha com hash, permissões).

## 4. Motor de precificação (Etapa 3)

Preço de venda = custo do produto + frete + taxas do gateway + despesas
operacionais + lucro desejado (fixo em R$ e/ou percentual), com preço mínimo
e arredondamento comercial configuráveis por produto e por fornecedor.
Margem calculada sobre o preço de venda (não sobre o custo). Se o custo do
fornecedor subir e a margem ficar abaixo do mínimo, o produto pausa sozinho.

## 5. Fornecedores — o que é possível por API autorizada

Arquitetura de conectores (`SupplierAdapter`: authenticate, searchProducts,
getProduct, getPrice, getStock, calculateShipping, createOrder,
getOrderStatus, getTracking, cancelOrder), implementando cada método **somente
onde houver API oficial e permissão**:

- **Mercado Livre:** API oficial permite consultar catálogo/preços com OAuth.
  Não existe API autorizada para comprar em nome do cliente → modo
  **catálogo + afiliado/processamento assistido**, identificado no painel.
- **Amazon:** Product Advertising API (conta de Associado) para catálogo e
  preços + links de afiliado. Sem automação de compra.
- **Shopee:** Open Platform é para lojistas venderem na própria loja;
  programa de afiliados para divulgação. Sem compra automatizada de terceiros.

Consequência prática: a automação completa (compra automática após pagamento)
só roda onde houver integração autorizada; nos demais, o pedido pago entra
numa **fila de processamento** no painel administrativo, claramente marcada,
para conclusão manual — nunca simulada como automática.

## 6. Pagamentos PagBank (Etapa 4, sandbox primeiro)

1. `reference_id` = ID do pedido interno (vínculo e idempotência).
2. Webhook com validação: token de callback **e** reconsulta do pedido na API
   do PagBank antes de aceitar o status.
3. Só processa pagamento com status confirmado na API (PAID).
4. Registro de charge ID, taxas e valor líquido (conciliação).
5. Cancelamento/reembolso pela API, com status próprios.
6. Tudo testado com `PAGSEGURO_SANDBOX_TOKEN` e URL sandbox; produção só é
   alterada após aprovação dos testes.
7. Na confirmação do pagamento: revalidar fornecedor (preço/estoque/margem/
   frete) antes de encaminhar a compra; inconsistência → pedido vai para
   revisão e inicia-se o fluxo de reembolso, sem compra duplicada
   (idempotência por pedido).

## 7. Etapas

> **Plano v2 (aprovado por Igor em 2026-12-09):** sem ambiente de staging —
> os testes acontecem no serviço que já existe (o PagBank continua com
> sandbox próprio da API antes de qualquer mudança em produção). Etapa 2
> dividida em 2A e 2B. A vitrine do marketplace fica atrás do menu "Loja"
> da home, sem misturar com a página de Coins. Prioridade de fornecedores:
> primeiro os de relação direta/autorizados; marketplaces grandes por último.

1. ✅ Análise e este documento.
2A. Banco de dados novo + área de fornecedores + login do painel
    (administrador configurado por variáveis de ambiente nesta etapa;
    usuários no banco entram com o dashboard completo).
2B. Catálogo de produtos do marketplace com cadastro manual.
3. Importador por URL + motor de precificação.
4. Pedidos + PagBank endurecido (sandbox → produção aprovada).
5. Conectores autorizados (ML catálogo, Amazon PA-API/afiliados, Shopee).
6. Automação, sincronização periódica e rastreamento.
7. Dashboard administrativo (vendas, lucro, taxas, problemas, gráficos).
8. Testes de segurança, falhas, pagamentos e responsividade.

## 7B. Módulo financeiro e controle de lucro (especificação de 2026-12-09)

- **Lucro por venda (backend, com histórico):** venda − custo do fornecedor −
  frete − taxa REAL do PagBank daquela transação − impostos − descontos −
  custos operacionais − reembolsos − chargebacks = lucro líquido e margem %.
  Taxa do PagBank usada no lucro é sempre a **efetivamente cobrada**,
  consultada na transação real — nunca uma taxa fictícia. As taxas
  configuradas no `PricingConfig` servem só como **estimativa de
  precificação**, e ficam separadas do resultado realizado.
- **Livro de movimentações (`LedgerEntry`):** toda movimentação registrada
  com tipo (venda, taxa, custo, frete, imposto, despesa, reembolso,
  chargeback), valor assinado e flag `realized`. Previsão/reserva
  (`realized=false`) nunca entra em total realizado. Pagamento pendente não
  é faturamento; reembolso não é venda.
- **Precificação (Etapa 3):** `PricingConfig` global — margem mínima, margem
  desejada, markup, preço mínimo, arredondamento comercial, taxas % e fixas
  estimadas, despesas variáveis e % de imposto configurável (o sistema não
  presume alíquota; quem define é o Igor conforme seu regime). Custo do
  fornecedor mudou → recalcula; abaixo da margem mínima → pausa o produto.
- **Conciliação:** pedidos internos × transações PagBank (order/charge ID),
  divergência vai para revisão (`NEEDS_REVIEW`).
- **Dashboard financeiro (Etapa 7):** faturamento diário/mensal, lucro
  líquido, gasto com fornecedores, taxas, impostos, pendentes, reembolsados,
  ticket médio, margem média, produtos mais lucrativos; relatórios por
  produto, fornecedor, pedido, período e categoria; saldos separados em
  recebido / disponível / a receber / comprometido com fornecedores.

## 7C. Privacidade do painel (especificação de 2026-12-09) — regra permanente

- Custo, margem, lucro, taxas do PagBank, despesas, relatórios e dados de
  fornecedores são **privados**: só na área administrativa autenticada.
- O controle é no **backend** (middleware + verificação de sessão em toda
  rota `/admin` e `/api/admin`), nunca só escondendo botão no frontend.
  APIs públicas jamais retornam campos financeiros.
- Cliente vê somente os próprios pedidos, pagamentos, preços de venda e
  entregas (a área do cliente nasce com "Minha conta", em etapa própria).
- Acessos administrativos registrados (`AdminAccessLog`: login com sucesso
  ou falha; mutações já vão para `IntegrationLog`). Credenciais de
  fornecedores criptografadas (AES-256-GCM).
- Permissões por função entram com os usuários do painel no banco
  (dashboard); na Etapa 2A há um único administrador via ambiente.
- **Teste obrigatório (Etapa 8):** sem login (e, quando existir, com conta
  de cliente) tentar abrir todas as rotas administrativas e endpoints
  financeiros — tudo deve ser negado, e nenhum dado financeiro pode vazar
  em resposta de API pública. Uma versão parcial desse teste (acesso sem
  login negado) é verificada já na entrega da Etapa 2A.

## 8. O que será necessário do Igor ao longo do caminho

- Definir login/senha do painel administrativo (guardados no cofre seguro).
- Etapa 5: criar aplicativo de desenvolvedor no Mercado Livre e conta no
  Amazon Associates, se quiser esses catálogos (guio passo a passo).
- Aprovar os testes em sandbox antes de qualquer mudança no PagBank de
  produção.
