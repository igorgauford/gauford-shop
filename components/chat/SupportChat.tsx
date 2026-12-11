"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FAQ,
  FALLBACK_ANSWER,
  GAU_GREETING_REPLY,
  GREETING_ANSWER,
  SUPPORT_ACTIONS,
  isGreeting,
  matchFaq,
  matchSmallTalk,
  type FaqAction,
} from "@/lib/chat/faq";

interface Message {
  from: "bot" | "user";
  text: string;
  actions?: FaqAction[];
}

const CHIP_IDS = ["pagamento", "prazo", "rastreio", "troca", "suporte"];

function KoalaAvatar({ size }: { size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-face.png"
      alt="Gau, o coala da Gauford"
      width={size}
      height={size}
      className="shrink-0 rounded-full bg-white object-cover ring-2 ring-white/30"
      style={{ width: size, height: size }}
    />
  );
}

export default function SupportChat() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const greetedRef = useRef(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (open && !greetedRef.current) {
      greetedRef.current = true;
      setMessages([{ from: "bot", text: GREETING_ANSWER }]);
    }
  }, [open ]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing, open]);

  if (!mounted || pathname?.startsWith("/admin")) return null;

  function answerFor(text: string): Message {
    if (isGreeting(text)) return { from: "bot", text: GAU_GREETING_REPLY };
    const smallTalk = matchSmallTalk(text);
    if (smallTalk) return { from: "bot", text: smallTalk };
    const hit = matchFaq(text);
    if (hit) return { from: "bot", text: hit.answer, actions: hit.actions };
    return { from: "bot", text: FALLBACK_ANSWER, actions: SUPPORT_ACTIONS };
  }

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || typing) return;
    const history = messages.map((m) => ({ from: m.from, text: m.text }));
    setMessages((prev) => [...prev, { from: "user", text }]);
    setInput("");
    setTyping(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      if (!res.ok) throw new Error("chat api");
      const data = (await res.json()) as {
        text: string;
        actions?: FaqAction[];
      };
      setMessages((prev) => [
        ...prev,
        { from: "bot", text: data.text, actions: data.actions },
      ]);
    } catch {
      // Se a API falhar, o FAQ local responde (o chat nunca fica mudo).
      setMessages((prev) => [...prev, answerFor(text)]);
    } finally {
      setTyping(false);
    }
  }

  const chips = FAQ.filter((f) => CHIP_IDS.includes(f.id));

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[30rem] max-h-[calc(100dvh-8rem)] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a1120] shadow-2xl">
          <div className="flex items-center justify-between bg-emerald-600 px-4 py-3">
            <div className="flex items-center gap-3">
              <KoalaAvatar size={44} />
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-white">
                  Gau da Gauford
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-emerald-950">
                    IA
                  </span>
                  <span className="rounded border border-white/50 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    BETA
                  </span>
                </p>
                <p className="text-xs text-emerald-100">
                  Me diz o que procura que eu acho pra você
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar o chat"
              className="rounded-full px-2 py-1 text-lg leading-none text-white hover:bg-emerald-500"
            >
              ✕
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {messages.map((m, i) => (
              <div key={i} className={m.from === "user" ? "flex justify-end" : "flex items-end gap-2"}>
                {m.from === "bot" && <KoalaAvatar size={26} />}
                <div
                  className={
                    m.from === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-emerald-600 px-3 py-2 text-sm text-white"
                      : "max-w-[85%] rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2 text-sm text-slate-100"
                  }
                >
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.actions && m.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {m.actions.map((a) =>
                        a.href.startsWith("mailto:") ? (
                          <a
                            key={a.href}
                            href={a.href}
                            className="rounded-full border border-emerald-400/60 px-3 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10"
                          >
                            {a.label}
                          </a>
                        ) : (
                          <Link
                            key={a.href}
                            href={a.href}
                            className="rounded-full border border-emerald-400/60 px-3 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10"
                          >
                            {a.label}
                          </Link>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex items-end gap-2">
                <KoalaAvatar size={26} />
                <div className="rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2 text-sm text-slate-300">
                  o Gau está digitando…
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 px-3 pb-2">
            {chips.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => send(f.chip)}
                className="rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-slate-200 ring-1 ring-white/15 hover:bg-white/10"
              >
                {f.chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 border-t border-white/10 px-3 py-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunta pro Gau…"
              aria-label="Pergunta pro Gau"
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-400"
            >
              Enviar
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Fechar o chat" : "Falar com o Gau, o coala da Gauford"}
        className="fixed bottom-4 right-4 z-50 rounded-full shadow-2xl transition-transform hover:scale-105"
      >
        <span className="relative block rounded-full ring-4 ring-emerald-500">
          <KoalaAvatar size={60} />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-md bg-[#0a1120] px-1.5 py-px text-[10px] font-bold leading-tight text-white ring-1 ring-white/50">
            IA
          </span>
        </span>
      </button>
    </>
  );
}
