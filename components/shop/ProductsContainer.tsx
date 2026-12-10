import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";

import BoatContainer from "./Boat";
import GenericProductsContainer from "./GenericProducts";
import TransitionLink from "../animations/Link";
import { usePathname } from "next/navigation";
import SliderParent from "../pages/home/Carousel";

export default function ProductsContainer() {
  const pathname = usePathname();

  const products = [
    {
      title: "Cassino",
      img: "/kakele/cassino.png",
      href: "/",
      disabled: true,
    },
    {
      title: "Coins",
      img: "/kakele/coins.png",
      href: "/coins",
    },
    {
      title: "Tesouros",
      img: "/kakele/treasure.png",
      href: "/",
      disabled: true,
    },
  ];

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className="flex h-full w-full max-w-[80vw] flex-col items-center"
      >
        <div className="absolute top-0 z-10 flex w-32 cursor-pointer items-center justify-center">
          <Image
            className="pointer-events-none rounded-3xl shadow-xl"
            src="/logo-face.png"
            width={200}
            height={200}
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
