import React from "react";
import { Card, CardBody } from "@nextui-org/react";
import Image from "next/image";
import { motion } from "framer-motion";
import { GenericProduct } from "@/types";
import TransitionLink from "../animations/Link";

interface ComponentProps {
  item: GenericProduct;
  index: number;
}

export default function ProductCard({ item, index }: ComponentProps) {
  const zoomVariants = {
    hover: { scale: 1.1 },
    initial: { scale: 1 },
  };

  return (
    <motion.div
      whileHover="hover"
      initial="initial"
      variants={zoomVariants}
      transition={{ duration: 0.3 }}
      className="flex flex-col"
    >
      <p className="botton-0 relative animate-pulse text-center font-bold ">
        {item.title}
      </p>
      <TransitionLink href={item.href}>
        <Card
          shadow="sm"
          key={index}
          className="mb-8 h-[6rem] w-[6rem] transform animate-pulse shadow-2xl transition duration-500 hover:scale-110"
        >
          <CardBody className="flex items-center overflow-hidden bg-none p-0">
            <Image
              className="z-10"
              src={item.img}
              width={64}
              height={64}
              alt={item.title}
            />
            <Image
              className="absolute"
              src="/kakele/box.png"
              width={100}
              height={300}
              quality={100}
              alt=""
            />
          </CardBody>
        </Card>
      </TransitionLink>
    </motion.div>
  );
}

export function ProductCardDisabled({ item, index }: ComponentProps) {
  const zoomVariants = {
    hover: { scale: 1.1 },
    initial: { scale: 1 },
  };

  return (
    <motion.div
      whileHover="hover"
      initial="initial"
      variants={zoomVariants}
      transition={{ duration: 0.3 }}
      className="flex flex-col"
    >
      <p className="botton-0 relative animate-pulse text-center font-bold ">
        {item.title}
      </p>
      <Card
        shadow="sm"
        key={index}
        className="mb-8 h-[6rem] w-[6rem] transform animate-pulse shadow-2xl transition duration-500 hover:scale-110"
      >
        <CardBody className="flex items-center overflow-hidden bg-none p-0">
          <Image
            className="z-10 grayscale"
            src={item.img}
            width={64}
            height={64}
            alt={item.title}
          />
          <Image
            className="absolute grayscale"
            src="/kakele/box.png"
            width={100}
            height={300}
            quality={100}
            alt=""
          />
          <div className="absolute left-2 top-2 z-10 rotate-[-10deg] rounded-xl bg-red-500 text-xs font-bold">
            Em Breve
          </div>
        </CardBody>
      </Card>
    </motion.div>
  );
}
