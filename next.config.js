/** @type {import('next').NextConfig} */
const path = require("path");
const nextConfig = {
  sassOptions: {
    includePaths: [path.join(__dirname, "styles")],
  },
  async headers() {
    return [
      {
        // Segurança anti-cópia/anti-clonagem em TODAS as rotas:
        // frame-ancestors 'none' + X-Frame-Options DENY impedem embutir
        // a loja dentro de outro site (clone em iframe); nosniff impede
        // o navegador de reinterpretar arquivos; Referrer-Policy limita
        // o que vaza pra fora; Permissions-Policy desliga câmera/microfone.
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // Artes da loja (cenario, icones do menu): sem cache forte o
        // navegador revalida cada imagem a cada navegacao, o que deixava
        // as transicoes lentas. 1h de cache + revalidacao em segundo plano.
        source: "/kakele/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/logo.png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
