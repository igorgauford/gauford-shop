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
 *
 * A restauração do Next pode acontecer DEPOIS do efeito de montagem,
 * então o scroll é reaplicado em alguns instantes seguintes (rAF,
 * 50ms, 200ms) para vencer essa corrida, e a restauração automática
 * do navegador é desligada (manual).
 */
export default function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    const toTop = () => window.scrollTo(0, 0);
    toTop();
    const raf = requestAnimationFrame(toTop);
    const t1 = setTimeout(toTop, 50);
    const t2 = setTimeout(toTop, 200);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [pathname]);

  return null;
}
