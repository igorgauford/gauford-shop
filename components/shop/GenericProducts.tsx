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
      className="fixed inset-x-0 bottom-0 flex flex-row items-end justify-center gap-2 px-2 sm:gap-4 lg:gap-8"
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
