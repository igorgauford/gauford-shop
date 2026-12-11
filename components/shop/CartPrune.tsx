"use client";

import { useEffect } from "react";

import { pruneCart } from "@/lib/cart/actions";

/**
 * Limpa do cookie os itens cujos produtos não estão mais ACTIVE
 * (ex.: saíram de estoque). Renderizado pela página do carrinho
 * quando o cookie tem itens que não viraram linhas visíveis.
 */
export default function CartPrune() {
  useEffect(() => {
    void pruneCart();
  }, []);
  return null;
}
