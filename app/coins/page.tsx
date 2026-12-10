"use client";

import TransitionLink from "@/components/animations/Link";
import KakeleCoinsContainer from "@/components/shop/coins/KakeleCoinsContainer";
import InteriorBackground from "@/components/ui/background/Interior";
import { Inter } from "next/font/google";
import Image from "next/image";

const inter = Inter({ subsets: ["latin"] });

export default function Home() {
  return (
    <div className={`${inter.className}`}>
      <InteriorBackground>
        <div className="absolute inset-0 z-10 flex w-screen flex-col items-center justify-center">
          <TransitionLink
            href="/"
            className="absolute top-0 z-10 flex w-32 items-center justify-center"
          >
            <Image
              className="pointer-events-none rounded-3xl shadow-xl"
              src="/logo-face.png"
              width={200}
              height={200}
              quality={100}
              alt="Gauford"
            />
          </TransitionLink>
          <KakeleCoinsContainer />
        </div>
      </InteriorBackground>
    </div>
  );
}
