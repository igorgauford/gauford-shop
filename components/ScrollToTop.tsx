"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Força o topo da página a cada troca de rota.
 *
 * Sem isto, ao voltar para uma página já visitada na sessão (ex.: sair
 * da home rolada até o link "Kakele Coins" e voltar pela casinha), o
 * navegador restaura a posição de rolagem antiga e a página abre
 * cortada em cima — a logo e o topo do navio somem da tela.
 */
export default function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
