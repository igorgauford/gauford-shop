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
      title: "Início",
      img: "/kakele/inicio.png",
      href: "/",
    },
    {
      title: "Loja",
      img: "/kakele/loja.png",
      href: "/loja",
    },
    {
      title: "Categorias",
      img: "/kakele/categorias.png",
      href: "/loja",
    },
    {
      title: "Ofertas",
      img: "/kakele/ofertas.png",
      href: "/loja?ofertas=1",
    },
    {
      title: "Coins",
      img: "/kakele/coins.png",
      href: "/coins",
    },
    {
      title: "Tesouros",
      img: "/kakele/treasure.png",
      href: "/loja?destaques=1",
    },
    {
      title: "Minha conta",
      img: "/kakele/conta.png",
      href: "/minha-conta",
    },
    {
      title: "Meus pedidos",
      img: "/kakele/pedidos.png",
      href: "/meus-pedidos",
    },
    {
      title: "Suporte",
      img: "/kakele/suporte.png",
      href: "/suporte",
    },
    {
      title: "Eventos",
      img: "/kakele/eventos.png",
      href: "/eventos",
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

        <GenericProductsContainer products={products} />
      </motion.div>
    </AnimatePresence>
  );
}
