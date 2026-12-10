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
      <KakeleCoinsContainer />
    </div>
  );
}
