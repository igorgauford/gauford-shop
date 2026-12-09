import { motion } from "framer-motion";
import ProductCard from "./ProductCard";
import { GenericProduct } from "@/types";
import Carousel from "../pages/home/Carousel";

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
      className="fixed bottom-0 flex flex-row gap-8"
    >
      <Carousel products={products} />
    </motion.div>
  );
}
