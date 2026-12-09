import { motion } from "framer-motion";
import Image from "next/image";

interface ComponentProps {
  children: React.ReactNode;
  name?: string;
  direction: "left" | "right";
  align: "top" | "bottom";
  className?: string;
}

export default function NPCDialog({
  children,
  className,
  name,
  direction,
  align,
}: ComponentProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative flex flex-col items-${
        direction === "left" ? "start" : "end"
      } w-fit justify-center rounded-lg border border-yellow-500/50 bg-black/60 px-6 ${className}`}
    >
      <motion.i
        initial={{ opacity: 0, x: direction === "left" ? -20 : 20 }}
        animate={{ opacity: 1, x: 0 }}
        className={`top-0 ${direction}-0 font-medium text-yellow-500 [text-shadow:0px_0px_14px_rgba(0,_0,_0,_0.8)]`}
      >
        {name}
      </motion.i>
      <motion.i
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center font-bold"
      >
        {children}
      </motion.i>
      <div
        className={`${align === "top" ? "rotate-180" : ""} absolute ${
          align === "top" ? "top-[-1.2rem]" : "bottom-[-1.2rem]"
        } h-[1.5rem] w-[1.5rem]`}
      >
        <Image
          alt=""
          width={32}
          height={32}
          src="/dialog/text-box-ornament--continue1.svg"
        />
      </div>
    </motion.div>
  );
}
