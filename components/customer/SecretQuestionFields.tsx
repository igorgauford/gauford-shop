"use client";

import { SECRET_QUESTIONS } from "@/lib/customers/secret";

const inputCls =
  "mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900";

/** Pergunta secreta + resposta (cadastro e completar cadastro). */
export default function SecretQuestionFields() {
  return (
    <>
      <label className="block text-sm font-medium">
        Pergunta secreta (para recuperar a senha)
        <select name="secretQuestion" required className={inputCls} defaultValue="">
          <option value="" disabled>
            Escolha uma pergunta…
          </option>
          {SECRET_QUESTIONS.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Resposta da pergunta secreta
        <input name="secretAnswer" required minLength={3} className={inputCls} />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          Guarde bem: é com ela, seu CPF e sua data de nascimento que você
          recupera a senha aqui no site.
        </span>
      </label>
    </>
  );
}
