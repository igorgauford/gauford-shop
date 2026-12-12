"use client";

/**
 * Conversão de COMPRA do Google Ads — dispara UMA vez por pedido, somente
 * quando a página de sucesso confirma o pagamento (status PAID no servidor),
 * com o valor real do pedido e o código como transaction_id (o Google
 * deduplica por transaction_id). Exige:
 * - NEXT_PUBLIC_GOOGLE_ADS_SEND_TO no formato "AW-.../rotulo"
 * - consentimento da categoria "marketing" (mesma regra LGPD dos pixels)
 * Nenhum dado pessoal é enviado — só valor, moeda e código do pedido.
 */
import { useEffect } from "react";
import { hasConsent } from "@/lib/cookies/consent";

const SEND_TO = process.env.NEXT_PUBLIC_GOOGLE_ADS_SEND_TO || "";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export default function PurchaseConversion({
  orderCode,
  totalCents,
  paid,
}: {
  orderCode: string;
  totalCents: number;
  paid: boolean;
}) {
  useEffect(() => {
    if (!paid || !SEND_TO || !orderCode) return;
    if (!hasConsent("marketing")) return;
    const key = `gauford_ads_conv_${orderCode}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // sem sessionStorage, segue (transaction_id deduplica no Google)
    }
    const fire = () => {
      window.gtag?.("event", "conversion", {
        send_to: SEND_TO,
        value: totalCents / 100,
        currency: "BRL",
        transaction_id: orderCode,
      });
    };
    if (window.gtag) {
      fire();
      return;
    }
    // gtag carrega via TrackingPixels (afterInteractive) — espera curta.
    const t = setInterval(() => {
      if (window.gtag) {
        clearInterval(t);
        fire();
      }
    }, 500);
    const stop = setTimeout(() => clearInterval(t), 10000);
    return () => {
      clearInterval(t);
      clearTimeout(stop);
    };
  }, [paid, orderCode, totalCents]);
  return null;
}
