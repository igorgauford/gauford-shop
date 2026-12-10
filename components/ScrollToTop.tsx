"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Força o topo da página a cada troca de rota.
 *
 * Sem isto, ao voltar para uma página já visitada na sessão (ex.: sair
 * da home rolada e voltar pela casinha da página de coins), a página
 * abre cortada em cima — a logo e o topo do navio somem da tela.
 *
 * A restauração de rolagem do navegador/Next pode acontecer DEPOIS do
 * efeito de montagem (foi o que se observou: um scrollTo único na
 * montagem não bastava no retorno a partir de /coins). Por isso, além
 * de desligar a restauração automática, um guarda fica ativo por
 * ~1,2s após cada navegação e devolve a página ao topo se algo a
 * rolar — o guarda é liberado assim que o próprio usuário rola
 * (roda do mouse/toque), para nunca brigar com ele.
 */
export default function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }

    let released = false;
    const release = () => {
      released = true;
    };
    const toTop = () => {
      if (!released && window.scrollY !== 0) window.scrollTo(0, 0);
    };

    toTop();
    const raf = requestAnimationFrame(toTop);
    const timers = [50, 200, 500, 1000].map((ms) => setTimeout(toTop, ms));
    const stopGuard = setTimeout(release, 1200);

    window.addEventListener("scroll", toTop, { passive: true });
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      clearTimeout(stopGuard);
      window.removeEventListener("scroll", toTop);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
    };
  }, [pathname]);

  return null;
}
