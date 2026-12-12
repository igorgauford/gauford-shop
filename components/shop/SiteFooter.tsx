import Link from "next/link";
import type { ReactNode } from "react";

import CookieSettingsButton from "@/components/cookies/CookieSettingsButton";

const TRUST_ITEMS = [
  {
    title: "Pagamento seguro",
    text: "Gateways oficiais: PagBank, Mercado Pago e NOWPayments",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: "Site seguro",
    text: "Conexão protegida por HTTPS",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        <circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    title: "Rastreio em todos os pedidos",
    text: "Acompanhe sua entrega em Meus pedidos",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 8l9-5 9 5v8l-9 5-9-5V8z" />
        <path d="M3 8l9 5 9-5" />
        <path d="M12 13v8" />
      </svg>
    ),
  },
  {
    title: "Troca garantida",
    text: "Conforme a política de trocas da loja",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9a8 8 0 0 1 14.5-3L20 7.5" />
        <path d="M20 3v4.5h-4.5" />
        <path d="M20 15a8 8 0 0 1-14.5 3L4 16.5" />
        <path d="M4 21v-4.5h4.5" />
      </svg>
    ),
  },
];

const PAYMENT_BADGES: { label: string; mark: ReactNode }[] = [
  {
    label: "Pix",
    mark: (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2.5l9.5 9.5-9.5 9.5L2.5 12 12 2.5z"
          fill="none"
          stroke="#32BCAD"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.4" fill="#32BCAD" />
      </svg>
    ),
  },
  {
    label: "PagBank",
    mark: (
      <span className="text-[15px] font-extrabold tracking-tight text-[#00582f]">
        Pag<span className="text-[#00a859]">Bank</span>
      </span>
    ),
  },
  {
    label: "Mercado Pago",
    mark: (
      <span className="text-[15px] font-extrabold tracking-tight text-[#009ee3]">
        Mercado Pago
      </span>
    ),
  },
  {
    label: "Visa",
    mark: (
      <span className="text-[15px] font-extrabold italic tracking-wide text-[#1a1f71]">
        VISA
      </span>
    ),
  },
  {
    label: "Mastercard",
    mark: (
      <svg width="30" height="20" viewBox="0 0 36 24" aria-hidden="true">
        <circle cx="13" cy="12" r="8" fill="#eb001b" />
        <circle cx="23" cy="12" r="8" fill="#f79e1b" fillOpacity="0.85" />
      </svg>
    ),
  },
  {
    label: "Elo",
    mark: (
      <span className="rounded-sm bg-[#ffcb05] px-1.5 py-0.5 text-[13px] font-extrabold lowercase text-black">
        elo
      </span>
    ),
  },
  {
    label: "Boleto",
    mark: (
      <svg width="22" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M3 5v14M6.5 5v14M9 5v14M12.5 5v14M15 5v14M19 5v14M21.5 5v14"
          stroke="#334155"
          strokeWidth="1.6"
        />
      </svg>
    ),
  },
  {
    label: "Bitcoin",
    mark: (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f7931a] text-[13px] font-bold text-white">
        ₿
      </span>
    ),
  },
  {
    label: "USDT",
    mark: (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#26a17b] text-[12px] font-bold text-white">
        ₮
      </span>
    ),
  },
  {
    label: "USDC",
    mark: (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2775ca] text-[12px] font-bold text-white">
        $
      </span>
    ),
  },
];

const LINKS = [
  { href: "/about", label: "Sobre a Gauford" },
  { href: "/contato", label: "Contato" },
  { href: "/suporte", label: "Perguntas frequentes" },
  { href: "/termos", label: "Termos de uso" },
  { href: "/privacidade", label: "Política de privacidade" },
  { href: "/entrega", label: "Política de entrega" },
  { href: "/trocas", label: "Trocas e devoluções" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#081830] text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          <span className="font-bold text-white">GAUFORD GAMING SHOP</span>
          <br />
          <span className="text-slate-400">
            Pix, cartão, boleto e criptomoedas · Rastreio em todos os pedidos
          </span>
        </p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-amber-400">
              {l.label}
            </Link>
          ))}
          <CookieSettingsButton />
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-6 lg:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-3"
            >
              <span className="shrink-0 text-emerald-400">{item.icon}</span>
              <span className="text-xs leading-snug">
                <span className="block text-sm font-bold text-white">
                  {item.title}
                </span>
                <span className="text-slate-400">{item.text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400">
            Formas de pagamento
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {PAYMENT_BADGES.map((b) => (
              <span
                key={b.label}
                title={b.label}
                aria-label={b.label}
                className="flex h-10 items-center gap-1.5 rounded-md bg-white px-3 shadow-sm"
              >
                {b.mark}
                {(b.label === "Pix" ||
                  b.label === "Boleto" ||
                  b.label === "Bitcoin" ||
                  b.label === "USDT" ||
                  b.label === "USDC") && (
                  <span className="text-sm font-bold text-slate-700">
                    {b.label}
                  </span>
                )}
              </span>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            Pagamentos processados com segurança pelos parceiros oficiais
            PagBank, Mercado Pago e NOWPayments (criptomoedas).
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-4 text-center text-xs leading-relaxed text-slate-500">
          <p>
            S L CASTILHO MERCEARIA LTDA · CNPJ 10.701.709/0001-78
            <br />
            Av. Tiradentes, nº 401 – Jardim Primavera, Camaragibe/PE – CEP
            54.753-460
            <br />
            Atendimento: suporte@gauford.com.br
          </p>
          <p className="mt-2">
            © {new Date().getFullYear()} Gauford Gaming Shop. Todos os direitos
            reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
