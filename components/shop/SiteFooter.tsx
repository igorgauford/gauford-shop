import Link from "next/link";

import CookieSettingsButton from "@/components/cookies/CookieSettingsButton";

const TRUST_ITEMS = [
  {
    title: "Pagamento seguro",
    text: "Pix ou cartão via PagBank",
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
            Pagamento via PagBank (Pix ou cartão) · Rastreio em todos os pedidos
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
