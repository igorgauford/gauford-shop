import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";

import TransitionLink from "@/components/animations/Link";
import KakeleCoinsContainer from "./KakeleCoinsContainer";

export default function ProductsContainer() {
  return (
    <div className="flex h-full w-full max-w-[80vw] flex-col items-center">
      <TransitionLink
        href="/"
        className="z-99 absolute top-0 flex w-52 cursor-pointer items-center justify-center"
      >
        <Image
          className="drop-shadow-xl"
          src="/logo.png"
          width={416}
          height={416}
          quality={100}
          alt="Gauford"
        />
      </TransitionLink>
      <TransitionLink
        href="/"
        title="Voltar para a página inicial"
        aria-label="Voltar para a página inicial"
        className="absolute left-4 top-4 z-50 flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-500/70 bg-black/60 text-amber-400 shadow-lg backdrop-blur-sm transition hover:scale-105 hover:bg-black/80"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M9 21v-6h6v6" />
        </svg>
      </TransitionLink>
      <KakeleCoinsContainer />
    </div>
  );
}
