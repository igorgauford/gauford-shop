import Link from "next/link";

import CookieSettingsButton from "@/components/cookies/CookieSettingsButton";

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
