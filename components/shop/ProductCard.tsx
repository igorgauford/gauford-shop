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
      className="flex w-1/6 flex-col items-center px-0.5"
    >
      <TransitionLink href={item.href}>
        <Card
          shadow="sm"
          key={index}
          className="h-12 w-12 transform bg-transparent shadow-none transition duration-500 hover:scale-110 sm:h-16 sm:w-16 md:h-16 md:w-16 lg:h-20 lg:w-20"
        >
          <CardBody className="flex items-center overflow-hidden bg-none p-0">
            <Image unoptimized
              className="z-10 h-full w-full object-contain"
              src={item.img}
              width={64}
              height={64}
              alt={item.title}
            />
          </CardBody>
        </Card>
      </TransitionLink>
      <p className="mt-1 text-center text-[10px] font-bold leading-tight sm:text-xs lg:text-sm">
        {item.title}
      </p>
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
      className="flex w-1/6 flex-col items-center px-0.5"
    >
      <Card
        shadow="sm"
        key={index}
        className="h-12 w-12 transform bg-transparent shadow-none transition duration-500 hover:scale-110 sm:h-16 sm:w-16 md:h-16 md:w-16 lg:h-20 lg:w-20"
      >
        <CardBody className="flex items-center overflow-hidden bg-none p-0">
          <Image unoptimized
            className="z-10 h-full w-full object-contain"
            src={item.img}
            width={64}
            height={64}
            alt={item.title}
          />
        </CardBody>
      </Card>
      <p className="mt-1 text-center text-[10px] font-bold leading-tight sm:text-xs lg:text-sm">
        {item.title}
      </p>
    </motion.div>
  );
}
