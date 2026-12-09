import { getProducts } from "@/lib/products/coins";
import { useEffect, useState } from "react";
import { KakeleCoin } from "@/types";
import KakeleCoinsContent, {
  KakeleCoinsContentEmpty,
  KakeleCoinsContentSkeleton,
} from "./KakeleCoinsContent";

export default function KakeleCoinsContainer() {
  const [product, setProducts] = useState<KakeleCoin | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      const fetchedProducts = await getProducts();
      setIsLoading(false);
      setProducts(fetchedProducts);
    };

    fetchProducts();
  }, []);

  if (product !== null && product?.amount > 0) {
    return <KakeleCoinsContent item={product} />;
  } else {
    if (isLoading) {
      return <KakeleCoinsContentSkeleton />;
    }
    return <KakeleCoinsContentEmpty />;
  }
}
