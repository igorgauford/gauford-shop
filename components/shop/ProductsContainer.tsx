import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

import BoatContainer from "./Boat";
import TransitionLink from "../animations/Link";
import { usePathname } from "next/navigation";
import SliderParent from "../pages/home/Carousel";
import { MenuList } from "./PublicMenu";

export default function ProductsContainer() {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className="flex h-full w-full max-w-[80vw] flex-col items-center"
      >
        <div className="absolute top-0 z-10 flex w-52 cursor-pointer items-center justify-center">
          <Image
            className="pointer-events-none drop-shadow-xl"
            src="/logo.png"
            width={416}
            height={416}
            quality={100}
            alt="Gauford"
          />
        </div>

        <BoatContainer />

        <MenuList />
      </motion.div>
    </AnimatePresence>
  );
}
