import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

import BoatContainer from "./Boat";
import GenericProductsContainer from "./GenericProducts";
import TransitionLink from "../animations/Link";
import { usePathname } from "next/navigation";
import SliderParent from "../pages/home/Carousel";
import { MENU_ITEMS } from "./PublicMenu";

export default function ProductsContainer() {
  const pathname = usePathname();

  const products = MENU_ITEMS.map((item) => ({
    title: item.title,
    img: item.img,
    href: item.href,
  }));

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className="flex h-full w-full max-w-[80vw] flex-col items-center"
      >
        <div className="absolute top-0 z-10 flex w-64 cursor-pointer items-center justify-center lg:relative lg:w-64">
          <Image unoptimized
            className="pointer-events-none drop-shadow-xl"
            src="/logo-final.png"
            width={1000}
            height={707}
            quality={100}
            alt="Gauford"
          />
        </div>

        <BoatContainer />

        <GenericProductsContainer products={products} />
      </motion.div>
    </AnimatePresence>
  );
}
