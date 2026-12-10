"use client";

import ProductsContainer from "@/components/shop/ProductsContainer";
import SeaBackground from "@/components/ui/background/Sea";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export default function SceneHome() {
  return (
    <div className={`${inter.className}`}>
      <SeaBackground>
        <div className="absolute inset-0 z-10 flex w-screen flex-col items-center justify-center">
          <ProductsContainer />
        </div>
      </SeaBackground>
    </div>
  );
}
