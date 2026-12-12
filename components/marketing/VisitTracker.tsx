"use client";

/**
 * Contador de visitas próprio (estatísticas do painel admin).
 * Só registra com o consentimento de "statistics" do visitante (LGPD) —
 * mesmo padrão dos pixels em TrackingPixels. Envia: página, origem
 * (referrer + UTMs + gclid, que é o que identifica clique de anúncio do
 * Google) e um id de sessão aleatório guardado só no navegador.
 * País/região/cidade e dispositivo são lidos no servidor.
 */
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { hasConsent } from "@/lib/cookies/consent";

const SESSION_KEY = "gauford_sid";

function sessionId(): string {
  try {
    let sid = window.sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2) + Date.now().toString(36);
      window.sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return "sem-sessao";
  }
}

export default function VisitTracker() {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const refresh = () => setAllowed(hasConsent("statistics"));
    refresh();
    window.addEventListener("gauford:consent-changed", refresh);
    return () => window.removeEventListener("gauford:consent-changed", refresh);
  }, []);

  useEffect(() => {
    if (!allowed || !pathname || pathname.startsWith("/admin")) return;
    const params = new URLSearchParams(window.location.search);
    const payload = {
      path: pathname,
      sessionId: sessionId(),
      referrer: document.referrer || null,
      utmSource: params.get("utm_source"),
      utmMedium: params.get("utm_medium"),
      utmCampaign: params.get("utm_campaign"),
      gclid: params.get("gclid"),
    };
    try {
      const body = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/analytics/track",
          new Blob([body], { type: "application/json" }),
        );
      } else {
        fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Silencioso: estatística nunca atrapalha a navegação.
    }
  }, [allowed, pathname]);

  return null;
}
