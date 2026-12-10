"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import {
  OPEN_COOKIE_SETTINGS_EVENT,
  readConsent,
  revokeConsent,
  saveConsent,
  type CookieConsent,
} from "@/lib/cookies/consent";

const NOTICE_TEXT =
  "Utilizamos cookies necessários para manter a Gauford segura e funcionando. Com sua autorização, também utilizamos cookies adicionais para melhorar sua experiência, entender o uso da loja e aprimorar nossas campanhas.";

interface Toggles {
  preferences: boolean;
  statistics: boolean;
  marketing: boolean;
}

const ALL_OFF: Toggles = { preferences: false, statistics: false, marketing: false };
const ALL_ON: Toggles = { preferences: true, statistics: true, marketing: true };

function Toggle({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg bg-white/5 px-3 py-3">
      <div>
        <p className="text-sm font-semibold text-white">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-amber-500" : "bg-slate-600"
        } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export default function CookieConsent() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [consent, setConsent] = useState<CookieConsent | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [toggles, setToggles] = useState<Toggles>(ALL_OFF);

  const refresh = useCallback(() => {
    const current = readConsent();
    setConsent(current);
    if (current) {
      setToggles({
        preferences: current.preferences,
        statistics: current.statistics,
        marketing: current.marketing,
      });
    } else {
      setToggles(ALL_OFF);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    refresh();
    const onOpen = () => {
      refresh();
      setPanelOpen(true);
    };
    const onChange = () => refresh();
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    window.addEventListener("gauford:consent-changed", onChange);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
      window.removeEventListener("gauford:consent-changed", onChange);
    };
  }, [refresh]);

  if (!mounted || pathname?.startsWith("/admin")) return null;

  const showBanner = consent === null && !panelOpen;

  const decide = (value: Toggles) => {
    saveConsent(value);
    setPanelOpen(false);
  };

  return (
    <>
      {showBanner && (
        <div className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4">
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#0b1f3a] p-4 shadow-2xl sm:p-5">
            <p className="text-sm font-bold text-white">🍪 Cookies na Gauford</p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{NOTICE_TEXT}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => decide(ALL_ON)}
                className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-[#0b1f3a] transition-colors hover:bg-amber-400"
              >
                Aceitar todos os cookies
              </button>
              <button
                type="button"
                onClick={() => decide(ALL_OFF)}
                className="rounded-lg bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                Rejeitar cookies adicionais
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(true)}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-300 underline decoration-slate-500 underline-offset-4 transition-colors hover:text-white"
              >
                Personalizar cookies
              </button>
            </div>
          </div>
        </div>
      )}

      {panelOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0b1f3a] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-base font-bold text-white">Configurações de cookies</h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setPanelOpen(false)}
                className="rounded-md px-2 py-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>

            {consent && (
              <p className="mt-2 rounded-lg bg-white/5 px-3 py-2 text-xs leading-relaxed text-slate-300">
                Seu consentimento atual foi registrado em{" "}
                {new Date(consent.at).toLocaleString("pt-BR")} — versão do aviso{" "}
                {consent.v}. Categorias adicionais autorizadas:{" "}
                {[
                  consent.preferences && "preferências",
                  consent.statistics && "estatísticas",
                  consent.marketing && "marketing",
                ]
                  .filter(Boolean)
                  .join(", ") || "nenhuma"}
                .
              </p>
            )}

            <div className="mt-4 space-y-2">
              <Toggle
                label="Estritamente necessários"
                description="Sessão de login, carrinho e segurança da loja. Sempre ativos — sem eles a loja não funciona."
                checked
                disabled
              />
              <Toggle
                label="Preferências"
                description="Lembram escolhas suas, como exibição e itens de comparação, para facilitar sua navegação."
                checked={toggles.preferences}
                onChange={(v) => setToggles((t) => ({ ...t, preferences: v }))}
              />
              <Toggle
                label="Estatísticas"
                description="Ajudam a entender como a loja é usada, de forma agregada, para melhorar a experiência."
                checked={toggles.statistics}
                onChange={(v) => setToggles((t) => ({ ...t, statistics: v }))}
              />
              <Toggle
                label="Marketing"
                description="Permitem medir e aprimorar campanhas e ofertas da própria loja."
                checked={toggles.marketing}
                onChange={(v) => setToggles((t) => ({ ...t, marketing: v }))}
              />
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => decide(toggles)}
                className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-[#0b1f3a] transition-colors hover:bg-amber-400"
              >
                Salvar preferências
              </button>
              {consent && (
                <button
                  type="button"
                  onClick={() => {
                    revokeConsent();
                    setToggles(ALL_OFF);
                    setPanelOpen(false);
                  }}
                  className="rounded-lg bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
                >
                  Revogar consentimento
                </button>
              )}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Você pode alterar ou revogar sua escolha quando quiser, aqui ou pelo link
              “Configurações de cookies” no rodapé. Comprar na loja não depende do seu
              consentimento.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
