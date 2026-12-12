"use client";

/**
 * Pixels de publicidade com consentimento (LGPD) — Fase 8 da Central de
 * Marketing. Regras:
 * - NENHUM pixel carrega sem o ID configurado nas variáveis de ambiente.
 * - NENHUM pixel carrega antes do consentimento da categoria:
 *   Meta/TikTok = "marketing"; Google Analytics 4 = "statistics".
 * - Nenhum dado pessoal (CPF, endereço, pagamento) é enviado — apenas os
 *   eventos padrão de página dos próprios pixels.
 * Quando o visitante muda o consentimento, o estado é relido na hora
 * (evento gauford:consent-changed, disparado por lib/cookies/consent).
 */
import Script from "next/script";
import { useEffect, useState } from "react";
import { hasConsent } from "@/lib/cookies/consent";

const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
const TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || "";
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "";

export default function TrackingPixels() {
  const [marketing, setMarketing] = useState(false);
  const [statistics, setStatistics] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setMarketing(hasConsent("marketing"));
      setStatistics(hasConsent("statistics"));
    };
    refresh();
    window.addEventListener("gauford:consent-changed", refresh);
    return () => window.removeEventListener("gauford:consent-changed", refresh);
  }, []);

  return (
    <>
      {marketing && META_PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}
      {marketing && TIKTOK_PIXEL_ID && (
        <Script id="tiktok-pixel" strategy="afterInteractive">
          {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["track","page","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.factory=function(e){return function(){var n=ttq._i[e]||[];return ttq.push([e].concat([].slice.call(arguments,0))),n}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(e){for(var n=ttq._i[e]||[],r=0;r<ttq.methods.length;r++)ttq.setAndDefer(n,ttq.methods[r]);return n};ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=r+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${TIKTOK_PIXEL_ID}');ttq.page();}(window,document,'ttq');`}
        </Script>
      )}
      {((statistics && GA_ID) || (marketing && GOOGLE_ADS_ID)) && (
        <>
          <Script
            id="gtag-src"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID || GOOGLE_ADS_ID}`}
          />
          <Script id="gtag-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());${statistics && GA_ID ? `gtag('config','${GA_ID}');` : ""}${marketing && GOOGLE_ADS_ID ? `gtag('config','${GOOGLE_ADS_ID}');` : ""}`}
          </Script>
        </>
      )}
    </>
  );
}
