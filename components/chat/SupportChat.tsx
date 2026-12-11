"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FAQ,
  FALLBACK_ANSWER,
  GREETING_ANSWER,
  SUPPORT_ACTIONS,
  isGreeting,
  matchFaq,
  type FaqAction,
} from "@/lib/chat/faq";

interface Message {
  from: "bot" | "user";
  text: string;
  actions?: FaqAction[];
}

const CHIP_IDS = ["pagamento", "prazo", "rastreio", "troca", "coins", "suporte"];

function ChatBubbleIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path
        fill="currentColor"
        d="M4 3h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
      />
      <rect x="6.5" y="8" width="2.4" height="2.4" fill="#065f46" />
      <rect x="10.8" y="8" width="2.4" height="2.4" fill="#065f46" />
      <rect x="15.1" y="8" width="2.4" height="2.4" fill="#065f46" />
    </svg>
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
    if (isGreeting(text)) return { from: "bot", text: GREETING_ANSWER };
    const hit = matchFaq(text);
    if (hit) return { from: "bot", text: hit.answer, actions: hit.actions };
    return { from: "bot", text: FALLBACK_ANSWER, actions: SUPPORT_ACTIONS };
  }

  function send(raw: string) {
    const text = raw.trim();
    if (!text || typing) return;
    setMessages((prev) => [...prev, { from: "user", text }]);
    setInput("");
    setTyping(true);
    window.setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [...prev, answerFor(text)]);
    }, 650);
  }

  const chips = FAQ.filter((f) => CHIP_IDS.includes(f.id));

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[30rem] max-h-[calc(100dvh-8rem)] w-[22rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a1120] shadow-2xl">
          <div className="flex items-center justify-between bg-emerald-600 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-white">Assistente Gauford</p>
              <p className="text-xs text-emerald-100">
                Respondo dúvidas frequentes na hora
              </p>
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
              <div key={i} className={m.from === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.from === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-emerald-600 px-3 py-2 text-sm text-white"
                      : "max-w-[85%] rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2 text-sm text-slate-100"
                  }
                >
                  <p>{m.text}</p>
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
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2 text-sm text-slate-300">
                  digitando…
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
              placeholder="Escreva sua dúvida…"
              aria-label="Escreva sua dúvida"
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
        aria-label={open ? "Fechar o chat de suporte" : "Abrir o chat de suporte"}
        className="fixed bottom-4 right-4 z-50 flex h-13 items-center gap-2 rounded-full bg-emerald-500 py-3 pl-4 pr-5 font-bold text-white shadow-lg ring-1 ring-emerald-300/40 hover:bg-emerald-400"
      >
        <ChatBubbleIcon />
        <span className="text-sm">Suporte</span>
      </button>
    </>
  );
}
