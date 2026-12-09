"use client";

import { useRouter } from "next/navigation";
import { animatePageOut } from "@/animations";

interface ComponentProps {
  href: string;
  className?: string;
  children?: React.ReactNode;
}

export default function TransitionLink({
  href,
  children,
  className,
}: ComponentProps) {
  const router = useRouter();

  const handleClick = () => {
    animatePageOut(href, router);
  };

  return (
    <div className={className} onClick={handleClick}>
      {children}
    </div>
  );
}
