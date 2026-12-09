import React, { useEffect } from "react";
import { motion } from "framer-motion";

import { KakeleCoin } from "@/types";

import "@/styles/RetroButton.scss";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@nextui-org/react";
import GenericProductSlider, {
  GenericProductSliderSkeleton,
} from "../product/Slider";
import NPCDialog from "@/components/Dialog";
import PaymentsContainer from "../payment/Card";
import CoinsPixForm from "../payment/pix/Form";

interface ComponentProps {
  item: KakeleCoin;
}

const servers = [
  {
    label: "Red",
    value: "red",
  },
  {
    label: "Blue",
    value: "blue",
  },
  {
    label: "White",
    value: "white",
  },
  {
    label: "Yellow",
    value: "yellow",
  },
  {
    label: "Orange",
    value: "orange",
  },
  {
    label: "Violet",
    value: "violet",
  },
  {
    label: "Pink",
    value: "pink",
  },
  {
    label: "Green",
    value: "green",
  },
  {
    label: "Lime",
    value: "lime",
  },
  {
    label: "Gold",
    value: "gold",
  },
];

export default function KakeleCoinsContent({ item }: ComponentProps) {
  const [value, setValue] = React.useState(Math.round(item.amount / 2) || 500);
  const [isPaymentModalOpen, setIsPaymentModalOpen] =
    React.useState<boolean>(false);
  const [paymentForm, setPaymentForm] = React.useState<any>(null);
  const { isOpen, onOpen, onOpenChange } = useDisclosure();

  const handleModalClose = () => {
    setPaymentForm(null);
    setIsPaymentModalOpen(false);
  };

  useEffect(() => {
    setPaymentForm(null);
    setIsPaymentModalOpen(false);
  }, [value]);

  const paymentMethods = [
    {
      label: "Pix",
      value: "pix",
      icon: (
        <svg
          fill="#03fcd7"
          version="1.1"
          id="Layer_1"
          xmlns="http://www.w3.org/2000/svg"
          x="0px"
          y="0px"
          viewBox="0 0 194 194"
        >
          <g>
            <path
              id="path2376_2_"
              d="M147.04,144.34c-7.02,0-13.6-2.7-18.57-7.67L101.7,109.9c-1.84-1.84-5.18-1.84-7.02,0L67.8,136.78
            c-4.97,4.97-11.55,7.67-18.57,7.67h-5.29l34.01,34.01c10.58,10.58,27.85,10.58,38.43,0l34.11-34.11L147.04,144.34L147.04,144.34z"
            />
            <path
              id="path2380_2_"
              d="M49.12,49.55c7.02,0,13.6,2.7,18.57,7.67L94.57,84.1c1.94,1.94,5.07,1.94,7.02,0l26.88-26.77
            c4.97-4.97,11.55-7.67,18.57-7.67h3.24l-34.11-34.11c-10.58-10.58-27.85-10.58-38.43,0L43.72,49.55H49.12L49.12,49.55z"
            />
            <path
              id="path2384_2_"
              d="M178.45,77.84l-20.62-20.62c-0.43,0.22-0.97,0.32-1.51,0.32h-9.39c-4.86,0-9.61,1.94-12.95,5.4
            L107.2,89.71c-2.48,2.48-5.83,3.78-9.07,3.78c-3.35,0-6.59-1.3-9.07-3.78L62.18,62.83c-3.45-3.45-8.2-5.4-12.95-5.4H37.68
            c-0.54,0-0.97-0.11-1.4-0.32L15.55,77.84c-10.58,10.58-10.58,27.85,0,38.43l20.62,20.62c0.43-0.22,0.86-0.32,1.4-0.32h11.55
            c4.86,0,9.61-1.94,12.95-5.4l26.88-26.88c4.86-4.86,13.39-4.86,18.24,0l26.77,26.77c3.45,3.45,8.2,5.4,12.95,5.4h9.39
            c0.54,0,0.97,0.11,1.51,0.32l20.62-20.62C189.03,105.58,189.03,88.42,178.45,77.84"
            />
          </g>
        </svg>
      ),
      form: (
        <CoinsPixForm
          amount={value}
          item={item}
          handleModalClose={handleModalClose}
          className="mx-2 mt-4 max-w-[80vw] p-4 xl:w-[20rem] 2xl:max-w-[40rem]"
        />
      ),
    },
    {
      label: "Outros",
      value: "others",
      icon: (
        <svg
          viewBox="0 0 48 48"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          fill="#000000"
        >
          <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
          <g
            id="SVGRepo_tracerCarrier"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></g>
          <g id="SVGRepo_iconCarrier">
            <title>Whatsapp-color</title> <desc>Created with Sketch.</desc>{" "}
            <defs> </defs>
            <g
              id="Icons"
              stroke="none"
              stroke-width="1"
              fill="none"
              fill-rule="evenodd"
            >
              <g
                id="Color-"
                transform="translate(-700.000000, -360.000000)"
                fill="#67C15E"
              >
                <path
                  d="M723.993033,360 C710.762252,360 700,370.765287 700,383.999801 C700,389.248451 701.692661,394.116025 704.570026,398.066947 L701.579605,406.983798 L710.804449,404.035539 C714.598605,406.546975 719.126434,408 724.006967,408 C737.237748,408 748,397.234315 748,384.000199 C748,370.765685 737.237748,360.000398 724.006967,360.000398 L723.993033,360.000398 L723.993033,360 Z M717.29285,372.190836 C716.827488,371.07628 716.474784,371.034071 715.769774,371.005401 C715.529728,370.991464 715.262214,370.977527 714.96564,370.977527 C714.04845,370.977527 713.089462,371.245514 712.511043,371.838033 C711.806033,372.557577 710.056843,374.23638 710.056843,377.679202 C710.056843,381.122023 712.567571,384.451756 712.905944,384.917648 C713.258648,385.382743 717.800808,392.55031 724.853297,395.471492 C730.368379,397.757149 732.00491,397.545307 733.260074,397.27732 C735.093658,396.882308 737.393002,395.527239 737.971421,393.891043 C738.54984,392.25405 738.54984,390.857171 738.380255,390.560912 C738.211068,390.264652 737.745308,390.095816 737.040298,389.742615 C736.335288,389.389811 732.90737,387.696673 732.25849,387.470894 C731.623543,387.231179 731.017259,387.315995 730.537963,387.99333 C729.860819,388.938653 729.198006,389.89831 728.661785,390.476494 C728.238619,390.928051 727.547144,390.984595 726.969123,390.744481 C726.193254,390.420348 724.021298,389.657798 721.340985,387.273388 C719.267356,385.42535 717.856938,383.125756 717.448104,382.434484 C717.038871,381.729275 717.405907,381.319529 717.729948,380.938852 C718.082653,380.501232 718.421026,380.191036 718.77373,379.781688 C719.126434,379.372738 719.323884,379.160897 719.549599,378.681068 C719.789645,378.215575 719.62006,377.735746 719.450874,377.382942 C719.281687,377.030139 717.871269,373.587317 717.29285,372.190836 Z"
                  id="Whatsapp"
                ></path>
              </g>
            </g>
          </g>
        </svg>
      ),
      link: "https://wa.me/+558197737188",
    },
    // {
    //   label: "Crypto",
    //   value: "crypto",
    //   icon: (
    //     <svg viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'>
    //       <g id='SVGRepo_bgCarrier' stroke-width='0'></g>
    //       <g id='SVGRepo_tracerCarrier' stroke-linecap='round' stroke-linejoin='round'></g>
    //       <g id='SVGRepo_iconCarrier'>
    //         {" "}
    //         <path
    //           fill-rule='evenodd'
    //           clip-rule='evenodd'
    //           d='M3.5 12C3.5 7.30558 7.30558 3.5 12 3.5C16.6944 3.5 20.5 7.30558 20.5 12C20.5 16.6944 16.6944 20.5 12 20.5C7.30558 20.5 3.5 16.6944 3.5 12ZM12 1.5C6.20101 1.5 1.5 6.20101 1.5 12C1.5 17.799 6.20101 22.5 12 22.5C17.799 22.5 22.5 17.799 22.5 12C22.5 6.20101 17.799 1.5 12 1.5ZM11 6C11 5.44772 10.5523 5 10 5C9.44772 5 9 5.44772 9 6V7H8C7.44772 7 7 7.44772 7 8C7 8.55228 7.44772 9 8 9V12V15C7.44772 15 7 15.4477 7 16C7 16.5523 7.44772 17 8 17H9V18C9 18.5523 9.44772 19 10 19C10.5523 19 11 18.5523 11 18V17H12V18C12 18.5523 12.4477 19 13 19C13.5523 19 14 18.5523 14 18V17H14.5C16.1569 17 17.5 15.6569 17.5 14C17.5 13.09 17.0949 12.2747 16.4551 11.7245C16.7984 11.2367 17 10.6419 17 10C17 8.34315 15.6569 7 14 7V6C14 5.44772 13.5523 5 13 5C12.4477 5 12 5.44772 12 6V7H11V6ZM13 15H10V13H12H14H14.5C15.0523 13 15.5 13.4477 15.5 14C15.5 14.5523 15.0523 15 14.5 15H13ZM13 9H10V11H12H14C14.5523 11 15 10.5523 15 10C15 9.44772 14.5523 9 14 9H13Z'
    //           fill='#e5b224'
    //         ></path>{" "}
    //       </g>
    //     </svg>
    //   ),
    //   form: (
    //     <CoinsCryptoForm
    //       item={item}
    //       handleModalClose={handleModalClose}
    //       className='xl:w-[20rem] max-w-[80vw] 2xl:max-w-[40rem] mt-4 p-4 mx-2'
    //     />a
    //   ),
    // },
  ];

  return (
    <div className="flex h-full w-full max-w-[90vw] flex-col">
      <div className="flex flex-col items-center justify-center gap-16">
        <motion.div className="relative mt-40 flex w-fit flex-col items-center">
          <div className="absolute inset-0 max-w-[90vw]">
            <GenericProductSlider
              maxValue={item.amount}
              item={item}
              value={value}
              setValue={setValue}
              className="left-[1rem] top-[145px] z-10 w-[20rem] md:top-[9rem]"
            />

            <NPCDialog
              direction="left"
              align="bottom"
              name="Gauford"
              className="right-[-10rem] top-[-2.5rem] z-10 md:right-[-10rem] md:top-[-2.5rem]"
            >
              <span>
                <span>Certo, vai custar:</span>
                <br />
                <span className="text-green-500">
                  {new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format((value / 500) * item.price)}
                </span>
              </span>
            </NPCDialog>

            <NPCDialog
              direction="right"
              align="top"
              name="Você"
              className="right-[-1.5rem] top-[12rem] z-10 md:right-[-1.5rem] md:top-[12rem]"
            >
              <span>
                <span>Quero comprar</span>{" "}
                <span className="text-turquoise">
                  {new Intl.NumberFormat("pt-BR").format(value)} {item.name}
                </span>
              </span>
            </NPCDialog>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              {!isPaymentModalOpen && (
                <motion.button
                  onClick={() => setIsPaymentModalOpen(true)}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="button button-retro is-warning relative left-[1rem] top-[4rem] z-10 md:top-[4rem]"
                >
                  Confirmar
                </motion.button>
              )}
            </motion.div>

            <motion.div
              className="absolute right-[1.2rem] top-[6rem] z-10"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <div className="animate-bounce cursor-pointer" onClick={onOpen}>
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
                  <g
                    id="SVGRepo_tracerCarrier"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  ></g>
                  <g id="SVGRepo_iconCarrier">
                    <path
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12ZM12 17.75C12.4142 17.75 12.75 17.4142 12.75 17V11C12.75 10.5858 12.4142 10.25 12 10.25C11.5858 10.25 11.25 10.5858 11.25 11V17C11.25 17.4142 11.5858 17.75 12 17.75ZM12 7C12.5523 7 13 7.44772 13 8C13 8.55228 12.5523 9 12 9C11.4477 9 11 8.55228 11 8C11 7.44772 11.4477 7 12 7Z"
                      fill="#fdae6d"
                    ></path>{" "}
                  </g>
                </svg>
              </div>
              <Modal
                backdrop="blur"
                isOpen={isOpen}
                onOpenChange={onOpenChange}
                classNames={{
                  backdrop:
                    "bg-gradient-to-t from-zinc-900 to-zinc-900/10 backdrop-opacity-20",
                }}
              >
                <ModalContent>
                  {(onClose) => (
                    <>
                      <ModalHeader className="flex flex-col gap-1">
                        Informações
                      </ModalHeader>
                      <ModalBody>
                        <p>
                          As moedas são transferidas manualmente para a sua
                          conta via Correio.
                        </p>
                        <p>O processo pode demorar alguns minutos.</p>
                      </ModalBody>
                      <ModalFooter>
                        <Button
                          color="danger"
                          variant="light"
                          onPress={onClose}
                        >
                          Fechar
                        </Button>
                      </ModalFooter>
                    </>
                  )}
                </ModalContent>
              </Modal>
            </motion.div>
          </div>

          <motion.img
            className="z-0 max-w-[95vw] md:w-[25rem] md:max-w-[40rem] 2xl:max-w-[40rem]"
            src="/kakele/interior_table.png"
            width={400}
            height={400}
            alt="Table"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          />
        </motion.div>
      </div>

      {isPaymentModalOpen && (
        <motion.div
          initial={{ opacity: 0, y: -100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -100 }}
          transition={{ duration: 0.5 }}
          className="relative mt-16 flex items-center justify-center pb-16 xl:absolute xl:right-16 xl:top-16 2xl:right-32"
        >
          {!paymentForm && (
            <PaymentsContainer handleModalClose={handleModalClose}>
              {paymentMethods.map((payment) => (
                <div
                  key={payment.label}
                  className="flex flex-col items-center justify-center gap-4 transition duration-500 ease-in-out hover:scale-105"
                >
                  <Card
                    key={payment.label}
                    className="bg-stone-900/30"
                    shadow="sm"
                    isPressable
                    onPress={() => {
                      if (payment.link) {
                        window.open(payment.link, "_blank");
                        return;
                      }
                      setPaymentForm(payment.form);
                    }}
                  >
                    <CardBody className="w-[7rem] overflow-visible p-4 drop-shadow-xl">
                      {payment.icon}
                    </CardBody>
                    <CardFooter className="text-md flex justify-center text-center font-bold">
                      <span>{payment.label}</span>
                    </CardFooter>
                  </Card>
                </div>
              ))}
            </PaymentsContainer>
          )}
          {paymentForm}
        </motion.div>
      )}
    </div>
  );
}

export function KakeleCoinsContentEmpty({}) {
  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex flex-col items-center justify-center gap-16">
        <motion.div className="relative mt-40 flex w-fit flex-col items-center">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url(/kakele/interior_table.png)" }}
          >
            <GenericProductSliderSkeleton className="left-[1rem] top-[9rem] z-10 w-[20rem] md:top-[9rem]" />

            <NPCDialog
              direction="left"
              align="bottom"
              name="Gauford"
              className="right-[-10rem] top-[-2.5rem] z-10 md:right-[-10rem] md:top-[-2.5rem]"
            >
              <span>Não há itens a venda neste momento.</span>
            </NPCDialog>
          </div>

          <motion.img
            className="z-0 max-w-[95vw] md:w-[25rem] md:max-w-[40rem] 2xl:max-w-[40rem]"
            src="/kakele/interior_table.png"
            width={400}
            height={400}
            alt="Table"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </motion.div>
      </div>
    </div>
  );
}

export function KakeleCoinsContentSkeleton({}) {
  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex flex-col items-center justify-center gap-16">
        <motion.div className="relative mt-40 flex w-fit flex-col items-center">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url(/kakele/interior_table.png)" }}
          >
            <GenericProductSliderSkeleton className="left-[1rem] top-[9rem] z-10 w-[20rem] md:top-[9rem]" />

            <NPCDialog
              direction="left"
              align="bottom"
              name="Gauford"
              className="right-[-10rem] top-[-2.5rem] z-10 md:right-[-10rem] md:top-[-2.5rem]"
            >
              <span>Verificando os produtos.</span>
            </NPCDialog>
          </div>

          <motion.img
            className="z-0 max-w-[95vw] md:w-[25rem] md:max-w-[40rem] 2xl:max-w-[40rem]"
            src="/kakele/interior_table.png"
            width={400}
            height={400}
            alt="Table"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </motion.div>
      </div>
    </div>
  );
}
