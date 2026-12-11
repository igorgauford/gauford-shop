import { permanentRedirect } from "next/navigation";

// As Kakele Coins não são mais vendidas (decisão do Igor em 2026-12-10).
// A página de Coins foi desativada: qualquer visita vai pra loja.
export default function CoinsPage() {
  permanentRedirect("/loja");
}
