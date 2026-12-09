"use client";

import { useEffect } from "react";
import { animatePageIn } from "@/animations";

export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    animatePageIn();
  }, []);

  return (
    <div>
      <div
        id="transition-element"
        className="z-100 fixed left-0 top-0 h-screen w-screen bg-[#0f0e1f]"
      ></div>
      {children}
    </div>
  );
}
