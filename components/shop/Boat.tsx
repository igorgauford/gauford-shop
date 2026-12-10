import { motion } from "framer-motion";
import Image from "next/image";
import NPCDialog from "../Dialog";

export default function BoatContainer() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -100 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -100 }}
      transition={{ duration: 0.5 }}
      className="absolute mt-56 flex flex-col items-center md:mt-60 lg:relative lg:mt-4"
    >
      {/* Palco da cena: em telas grandes (lg+) a cena inteira — navio e
          diálogo, posicionados em offsets fixos para o palco de 35rem —
          é ampliada uniformemente a partir do topo central, para o navio
          ocupar uma faixa proporcional da tela no PC sem descolar o
          diálogo do convés. A arte original tem 1347px de largura, então
          mesmo a maior escala (2.05x → ~1148px) segue nítida. */}
      <div className="relative flex origin-top flex-col items-center lg:scale-[1.0] xl:scale-[1.15] 2xl:scale-[1.3]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="absolute top-[-5rem] ml-40 md:top-[-2rem] md:ml-56 lg:ml-72"
      >
        <NPCDialog
          direction="left"
          align="bottom"
          name="Gauford"
          className="right-[-2rem] top-[6rem] z-10 md:right-[-2.6rem] md:top-[7.5rem]"
        >
          <span>
            <span>Seja bem-vindo(a) ao </span>{" "}
            <span className="text-green-500">Meu Navio</span>
          </span>
        </NPCDialog>
      </motion.div>
      <motion.img
        className="z-1 max-w-[25rem] [image-rendering:pixelated] md:w-[35rem] md:max-w-[40rem] 2xl:max-w-[40rem]"
        src="/kakele/boat.png"
        width={400}
        height={400}
        alt="Boat"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        whileHover={{ scale: 1.05 }}
      />
      </div>
    </motion.div>
  );
}
