# Central de Marketing e Publicidade Automatizada — plano e estado (2026-12-11)

Spec do Igor (2026-12-11 20:34), 9 fases. Regras permanentes: nada de conexão
inventada, campanha simulada, desconto/avaliação/promessa inventada; nenhum
gasto, aumento de orçamento ou publicação de campanha sem aprovação explícita
do responsável; nenhum pixel antes do consentimento LGPD; nenhum dado
pessoal (CPF, endereço, pagamento) vai para plataforma de anúncios.

## ✅ Feito agora (não depende de conta externa)

### Fase 2 — Feeds de produtos (lib/marketing/feed.ts)
- `GET /feed/google` — XML RSS 2.0 (Google Merchant Center)
- `GET /feed/meta` — CSV (catálogo Meta)
- `GET /feed/tiktok` — CSV (catálogo TikTok)
- Fonte: catálogo real. Só produtos ACTIVE, com foto, estoque ≠ 0 e margem
  registrada ≥ 10%. Campos: SKU, título, descrição, foto, preço atual,
  disponibilidade, categoria, marca e link para a página do produto em
  gauford.com.br (nunca marketplace externo). Gerados na hora: mudou
  preço/estoque, mudou o feed.

### Fase 8 — Pixels com consentimento (components/marketing/TrackingPixels.tsx)
- Meta Pixel, TikTok Pixel e GA4 carregam SOMENTE se: (1) o ID estiver nas
  variáveis de ambiente do Render (NEXT_PUBLIC_META_PIXEL_ID,
  NEXT_PUBLIC_TIKTOK_PIXEL_ID, NEXT_PUBLIC_GA_MEASUREMENT_ID) e (2) o
  visitante tiver consentido a categoria (marketing p/ Meta/TikTok,
  statistics p/ GA4) no aviso de cookies já existente.
- Hoje nenhum ID está configurado → nenhum pixel carrega. Estado honesto.

### Fase 7 — Central de Marketing no admin (/admin/marketing)
- Nova seção no topo da página de Marketing: status real de cada
  plataforma, URL do feed + nº de produtos no feed, estado do pixel,
  produtos no feed, pedidos pagos e receita de pedidos pagos (dados reais
  da loja). CAC/ROAS/CPA só aparecem quando houver conta conectada —
  o painel diz isso explicitamente. Receita nunca é apresentada como lucro.

## ⏳ Depende do Igor (contas externas — uma de cada vez, micro-passos)
1. **Google Merchant Center** — criar conta com o CNPJ
   10.701.709/0001-78, reivindicar gauford.com.br, cadastrar o feed
   /feed/google. Depois Google Ads + ID do GA4.
2. **Meta Business** — criar/verificar a empresa, criar o catálogo
   apontando para /feed/meta, criar o pixel e informar o ID.
3. **TikTok Ads** — criar a conta, catálogo com /feed/tiktok, pixel e ID.
Com os IDs em mãos, Muse grava as variáveis no Render e valida os eventos.

## Não feito (e por quê)
- Fases 3–6 (seleção de produtos p/ anúncio, criativos, campanhas,
  automações de otimização): dependem das contas conectadas. A base está
  pronta (feed + painel + pixels). Nenhuma campanha foi criada, nenhum
  valor foi gasto, nenhuma conexão foi simulada.
