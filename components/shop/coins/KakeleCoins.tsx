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
        className="z-99 absolute top-0 flex w-32 cursor-pointer items-center justify-center"
      >
        <Image
          className="rounded-3xl shadow-xl"
          src="/logo-face.png"
          width={200}
          height={200}
          quality={100}
          alt="Gauford"
        />
      </TransitionLink>
      <KakeleCoinsContainer />
    </div>
  );
}
