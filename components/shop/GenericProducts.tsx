import { motion } from "framer-motion";
import ProductCard, { ProductCardDisabled } from "./ProductCard";
import { GenericProduct } from "@/types";

interface ComponentProps {
  products: GenericProduct[];
}

export default function GenericProductsContainer({
  products: products,
}: ComponentProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      transition={{ delay: 0.5, duration: 0.5 }}
      className="mt-auto flex w-full flex-row flex-wrap items-start justify-center gap-x-1 gap-y-3 px-1 pb-28 sm:gap-x-3 sm:pb-3 lg:mx-auto lg:max-w-2xl"
    >
      {products &&
        products.map((product, index) =>
          product.disabled ? (
            <ProductCardDisabled key={index} item={product} index={index} />
          ) : (
            <ProductCard key={index} item={product} index={index} />
          ),
        )}
    </motion.div>
  );
}
