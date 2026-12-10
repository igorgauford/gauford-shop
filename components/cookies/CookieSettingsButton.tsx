"use client";

import { openCookieSettings } from "@/lib/cookies/consent";

/** Link do rodapé que reabre o painel de configurações de cookies. */
export default function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className="hover:text-amber-400"
    >
      Configurações de cookies
    </button>
  );
}
