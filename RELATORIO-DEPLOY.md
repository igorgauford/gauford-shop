# RELATORIO-DEPLOY — gauford-shop (Site Gauford)

Preparação de deploy para o Render, feita em 2026-12-09 a partir do ZIP
`Site_Gauford_1.zip` enviado pelo Igot. Projeto Next.js 14 + Prisma/PostgreSQL.

> **SEGURANÇA:** o `.env.local` contém segredos reais (tokens PagSeguro, chave
> de API, token de bot do Telegram, URIs de banco). Ele **nunca** foi
> commitado (coberto pelo `.gitignore`) e **não** está no manifesto de push.
> Neste relatório os segredos são citados só pelo nome da variável.

---

## 1. Correções de build (mínimas, 3 arquivos + 1 proteção)

O projeto não instalava nem buildava numa máquina limpa. Correções:

1. **`.npmrc` (novo): `legacy-peer-deps=true`**
   `npm install` puro falhava com ERESOLVE: `@nextui-org/react@^2.2.9` hoje
   resolve para 2.6.11, que exige `framer-motion>=11.5.6`, mas o projeto usa
   `framer-motion@^10`. O `.npmrc` faz o `npm install` padrão (local e Render)
   aceitar a resolução legada, sem trocar nenhuma biblioteca.

2. **`package.json`: `@nextui-org/react` fixado em `2.2.9` exato**
   Com a faixa `^2.2.9`, o npm instalava a 2.6.11, cujos subpacotes novos
   (`@nextui-org/alert` etc.) conflitam com os subpacotes antigos fixados no
   projeto (`@nextui-org/theme@2.1.17` não exporta `alert`;
   `@nextui-org/system@2.0.15` não exporta `useProviderContext`) → webpack
   quebrava. A 2.2.9 é a versão da época dos demais pacotes fixados e o app só
   importa de `@nextui-org/react` e `@nextui-org/system`.

3. **`package.json`: `sass` movido de devDependencies → dependencies**
   `styles/RetroButton.scss` é importado por
   `components/shop/coins/KakeleCoinsContent.tsx`, ou seja, o `sass` é
   necessário **no build**. Se o ambiente de build omitir devDependencies
   (NODE_ENV=production), o build quebra — foi exatamente o bug que derrubou
   um deploy do jogo harcal-mmorpg. Os demais pacotes de build (typescript,
   tailwindcss, postcss, autoprefixer, eslint) já estavam em dependencies.

4. **Proteção de dados: JSONs históricos de pedidos fora do Git**
   `data/payments/pix/*.json` são registros de webhooks do PagSeguro com
   dados de clientes (nome, e-mail, tax_id, payloads Pix). O código só
   **escreve** nesses arquivos (auditoria); nunca lê os antigos. Eles foram
   removidos do versionamento (`git rm --cached`, continuam no disco local) e
   o `.gitignore` ganhou `data/payments/pix/*.json`. Um `.gitkeep` mantém a
   pasta existindo no deploy para a escrita do webhook não falhar.
   Observação: no plano free do Render o disco é efêmero — esses arquivos de
   auditoria se perdem a cada redeploy (limitação pré-existente do projeto).

**Resultado:** `npm install` OK e `npm run build` **verde** (Next.js 14.2.35;
rotas `/`, `/about`, `/coins` estáticas + APIs `/api/payment/pix` e
`/api/products/kakele-coin` dinâmicas). Único aviso: `experimental.serverActions`
booleano no `next.config.js` é legado e ignorado (server actions já são padrão).

**Nota de ambiente (só local, não afeta o Render):** nesta máquina o download
dos binários do Prisma (`binaries.prisma.sh`) cai por ECONNRESET por causa do
proxy de saída; foi contornado baixando os engines 5.22.0 com curl e apontando
`PRISMA_QUERY_ENGINE_LIBRARY`/`PRISMA_SCHEMA_ENGINE_BINARY` para eles. Nada
disso foi gravado no projeto — no Render o `postinstall` (`prisma generate`)
baixa direto, sem proxy.

## 2. Diagnóstico

### 2a. Produtos: vêm do banco (Prisma), sem seed
- A vitrine lê de `KakeleCoinProduct` via `GET /api/products/kakele-coin`
  (Prisma, `lib/db.ts`), chamada pela server action `lib/products/coins`
  a partir do client component da página `/coins`.
- A pasta `data/` **não** tem produtos — só os JSONs de pedidos Pix acima.
- **Não existe seed** em lugar nenhum (sem `prisma.seed` no package.json, sem
  arquivo de seed). Um banco novo nasce **vazio** e a loja mostra o estado
  "vazio" até o produto ser criado via `POST /api/products/kakele-coin`
  (protegido por `WEBSITE_API_KEY`; o handler faz create/update de um único
  produto — a loja trabalha com 1 registro, `take: 1`).

### 2b. Migrations: não há — usar `prisma db push`
- `prisma/` contém **apenas** `schema.prisma` (modelos `KakeleCoinProduct` e
  `KakeleCoinTransaction`). Sem pasta `migrations/`, `prisma migrate deploy`
  não tem o que aplicar.
- Comando correto num banco novo: **`npx prisma db push`** (já está no
  `startCommand` do render.yaml, roda a cada boot e é idempotente).

### 2c. MongoDB/mongoose: código morto
- `lib/database/` (conexão mongoose + schema `KakeleCoin`) **não é importado
  por nenhuma página, rota ou componente** — grep em todo o app confirma.
- `MONGODB_URI` só é lida dentro desse código morto. A ausência dela **não
  quebra boot nem rota nenhuma**. (As transações reais são gravadas no
  PostgreSQL via Prisma, em `KakeleCoinTransaction`.)

### 2d. Variáveis de ambiente (só nomes)
**Obrigatórias para subir e a vitrine funcionar:**
- `DATABASE_URL` — Prisma (generate no build + queries nas rotas).
- `NEXT_PUBLIC_WEBSITE_URL` — a server action de produtos monta a URL da
  própria API com ela; **precisa terminar com `/`** (o código concatena
  direto: `URL + "api/products/..."`). No deploy, vale a URL do Render.
- `WEBSITE_API_KEY` — autorização da API de produtos; sem ela, `/coins`
  recebe 401 e mostra a loja vazia.

**Só afetam funções específicas:**
- `PAGSEGURO_TOKEN`, `PAGSEGURO_CALLBACK_QUERY_TOKEN` — checkout Pix e
  validação do webhook (`/api/payment/pix`).
- `CRYPTO_API_KEY` — cotação/pagamento cripto (`lib/payment/crypto`).
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_CHAT_ID` — aviso de venda no Telegram
  (disparado pelo webhook Pix).
- `PAGSEGURO_SANDBOX_TOKEN` — presente no `.env.local`, **não referenciada**
  pelo código atual.
- `MONGODB_URI` — só no código morto (item 2c).

Todas estão declaradas no `render.yaml` com `sync: false` (preenchidas no
painel do Render; nenhum valor real em arquivo).

### 2e. Conectividade do DATABASE_URL atual (.env.local)
- O host é um PostgreSQL no **Supabase** (`***.supabase.co`, porta 5432).
- Daqui desta máquina o Prisma retornou **"Can't reach database server"** —
  **não** foi erro de autenticação: a rede desta VM só sai por proxy HTTP e
  bloqueia TCP direto na 5432, então o teste é inconclusivo sobre o banco em
  si (pode estar vivo; projetos free do Supabase também pausam por
  inatividade). A validação definitiva é de dentro do Render ou de uma rede
  com saída TCP liberada.
- Independente disso, o plano abaixo cria um banco **novo no Neon**; se o
  banco antigo tiver o produto cadastrado e voltar a responder, dá para
  migrar o registro depois — sem seed, o cadastro é 1 POST autenticado.

## 3. Arquivos de deploy criados

| Arquivo | O que é |
|---|---|
| `render.yaml` | Blueprint: web Node free, build `npm install && node tools/unzip-public.mjs && npm run build`, start `npx prisma db push && npm run start`, healthCheck `/`, 10 env vars `sync: false` |
| `public-assets.zip` | Todo o `public/` (30 arquivos, ~6,4 MB) — sobe pro GitHub por upload direto, fora do manifesto de texto |
| `tools/unzip-public.mjs` | Extrai o zip para `public/` no build; Node puro (zlib), confere CRC32/tamanho e recusa zip-slip. Testado: apaguei `public/`, rodei o script, MD5 de todos os arquivos idênticos |
| `~/workspace/gauford-shop-push-manifest` | 64 caminhos (texto) para o push via conector GitHub — gerado de `git ls-files`, sem `.env.local`, sem `public/`, sem o zip, sem os JSONs de pedidos |

## 4. Passo a passo restante (deploy)

1. **GitHub:** criar o repo (ex.: `igorgauford/gauford-shop`) e subir:
   - upload direto de `public-assets.zip` (raiz do repo);
   - push dos 64 arquivos do manifesto via conector (`github push-files`,
     source `~/workspace/gauford-shop`).
2. **Neon:** criar projeto PostgreSQL (região São Paulo) e copiar a
   connection string **pooled**.
3. **Render:** New → Blueprint → conectar o repo → ao aplicar, preencher as
   variáveis `sync: false`:
   - `DATABASE_URL` = string do Neon;
   - `NEXT_PUBLIC_WEBSITE_URL` = `https://gauford-shop.onrender.com/` (com a
     barra final; ajustar se o nome do serviço mudar);
   - as demais copiadas do `.env.local` dele (valores só no painel).
4. **Primeiro boot:** o start roda `prisma db push` (cria as 2 tabelas) e
   sobe o Next. Conferir `/` e `/coins` (loja vazia até o passo 5).
5. **Cadastrar o produto:** `POST /api/products/kakele-coin` com header
   `Authorization: <WEBSITE_API_KEY>` e o corpo do produto (nome, amount,
   price, iconURL) — ou pedir para a Muse fazer via script.
6. **PagSeguro:** conferir se a URL de notificação/webhook no painel do
   PagSeguro aponta para `https://<serviço>.onrender.com/api/payment/pix`.

## 5. Commits

- `57cc006` — Extrai projeto original do ZIP (Site Gauford) sem .env.local
- `b4be505` — Corrige build: .npmrc legacy-peer-deps, @nextui-org/react fixo
  em 2.2.9, sass em dependencies; exclui JSONs históricos de pedidos
  (dados de clientes) do versionamento
- `dc5651f` — Prepara deploy: render.yaml (Blueprint), tools/unzip-public.mjs
  e public-assets.zip
- (este relatório entra no commit seguinte)
