"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { motion } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import createPixOrder from "@/lib/payment/pagseguro";
import { useState } from "react";

import QRCode from "react-qr-code";

import "@/styles/OldPaper.css";
import { Tooltip } from "@nextui-org/react";
import { KakeleCoin } from "@/types";

interface ComponentProps {
  className?: string;
  item: KakeleCoin;
  amount: number;
  handleModalClose: () => void;
}

const formSchema = z.object({
  nickname: z
    .string()
    .min(3, { message: "O nome deve ter pelo menos 3 letras" })
    .refine((data) => /^[a-zA-Z]+$/.test(data), {
      message: "O nome deve conter apenas letras",
    }),
  email: z.string().email({ message: "O e-mail deve ser válido" }),
  phone: z
    .string()
    .min(10, { message: "O telefone deve ter pelo menos 10 dígitos" })
    .refine((data) => /^\d+$/.test(data), {
      message: "O telefone deve conter apenas números",
    }),
  server: z.string({ required_error: "Selecione um servidor" }).min(1),
});

export default function CoinsPixForm({
  className,
  handleModalClose,
  item,
  amount,
}: ComponentProps) {
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isloading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nickname: "",
      email: "",
      phone: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);

    createPixOrder({
      status: "PENDING",
      buyer_nickname: values.nickname,
      buyer_server: values.server,
      buyer_email: values.email,
      buyer_phone: values.phone,
      product_name: item.name,
      product_amount: amount,
      product_price: item.price,
    })
      .then((res) => {
        setQrCode(res);
        setIsLoading(false);
      })
      .catch((err) => {
        setError(err);
        setIsLoading(false);
      });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -100 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -100 }}
      transition={{ duration: 0.5 }}
      className={`flex h-full w-full flex-col items-center`}
    >
      <div
        className={`${className} bg__card--yellow shadow-retro container__border--retro z-10 flex w-[20rem] max-w-sm transform flex-col items-center justify-center gap-4 rounded-lg px-6 py-4  text-black/80 transition duration-500 ease-in-out hover:scale-105`}
      >
        <div
          onClick={() => {
            setError(null);
            setQrCode(null);
            handleModalClose();
          }}
          className="absolute right-[-0.5rem] top-[-0.5rem] cursor-pointer rounded-full bg-black"
        >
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
                d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12ZM8.96963 8.96965C9.26252 8.67676 9.73739 8.67676 10.0303 8.96965L12 10.9393L13.9696 8.96967C14.2625 8.67678 14.7374 8.67678 15.0303 8.96967C15.3232 9.26256 15.3232 9.73744 15.0303 10.0303L13.0606 12L15.0303 13.9696C15.3232 14.2625 15.3232 14.7374 15.0303 15.0303C14.7374 15.3232 14.2625 15.3232 13.9696 15.0303L12 13.0607L10.0303 15.0303C9.73742 15.3232 9.26254 15.3232 8.96965 15.0303C8.67676 14.7374 8.67676 14.2625 8.96965 13.9697L10.9393 12L8.96963 10.0303C8.67673 9.73742 8.67673 9.26254 8.96963 8.96965Z"
                fill="#d22d2d"
              ></path>
            </g>
          </svg>
        </div>
        {!qrCode && !error && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-2">
              <FormField
                control={form.control}
                name="nickname"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Nickname</FormLabel>
                    <FormControl>
                      <Input placeholder="Gauford" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="exemplo@gmail.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Contato</FormLabel>
                    <FormControl>
                      <Input placeholder="+55 11 9999-9999" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="server"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Servidor</FormLabel>
                    <Select onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="red">Red</SelectItem>
                        <SelectItem value="blue">Blue</SelectItem>
                        <SelectItem value="pink">Pink</SelectItem>
                        <SelectItem value="violet">Violet</SelectItem>
                        <SelectItem value="yellow">Yellow</SelectItem>
                        <SelectItem value="green">Green</SelectItem>
                        <SelectItem value="lime">Lime</SelectItem>
                        <SelectItem value="orange">Orange</SelectItem>
                        <SelectItem value="white">White</SelectItem>
                        <SelectItem value="gold">Gold</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex items-center justify-center">
                {isloading ? (
                  <button className="disabled button button-retro is-gray pointer-events-none h-8 cursor-not-allowed">
                    <span className="relative top-[-0.3rem]">Continuar</span>
                  </button>
                ) : (
                  <button className="button button-retro is-primary h-8">
                    <span className="relative top-[-0.3rem]">Continuar</span>
                  </button>
                )}
              </div>
            </form>
          </Form>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center text-center">
            <svg
              className="h-[14rem] w-[14rem]"
              fill="#e13737"
              width="100%"
              height="100%"
              viewBox="0 0 1024 1024"
              xmlns="http://www.w3.org/2000/svg"
              stroke="#e13737"
            >
              <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
              <g
                id="SVGRepo_tracerCarrier"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></g>
              <g id="SVGRepo_iconCarrier">
                <path d="M520.741 163.801a10.234 10.234 0 00-3.406-3.406c-4.827-2.946-11.129-1.421-14.075 3.406L80.258 856.874a10.236 10.236 0 00-1.499 5.335c0 5.655 4.585 10.24 10.24 10.24h846.004c1.882 0 3.728-.519 5.335-1.499 4.827-2.946 6.352-9.248 3.406-14.075L520.742 163.802zm43.703-26.674L987.446 830.2c17.678 28.964 8.528 66.774-20.436 84.452a61.445 61.445 0 01-32.008 8.996H88.998c-33.932 0-61.44-27.508-61.44-61.44a61.445 61.445 0 018.996-32.008l423.002-693.073c17.678-28.964 55.488-38.113 84.452-20.436a61.438 61.438 0 0120.436 20.436zM512 778.24c22.622 0 40.96-18.338 40.96-40.96s-18.338-40.96-40.96-40.96-40.96 18.338-40.96 40.96 18.338 40.96 40.96 40.96zm0-440.32c-22.622 0-40.96 18.338-40.96 40.96v225.28c0 22.622 18.338 40.96 40.96 40.96s40.96-18.338 40.96-40.96V378.88c0-22.622-18.338-40.96-40.96-40.96z"></path>
              </g>
            </svg>
            <span className="text-3xl font-bold">Ocorreu um erro</span>
            <span className="text-1xl">Entre em contato com o suporte</span>
          </div>
        )}

        {qrCode && (
          <div className="h-full w-full">
            <div className="rounded border-4 border-teak-600 shadow-lg shadow-teak-600">
              <QRCode
                className="bg-white p-4"
                size={256}
                style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                value={qrCode}
                viewBox={`0 0 256 256`}
              />
            </div>
            <div className="flex flex-row items-center justify-center">
              <div className="my-2 h-8 w-full items-center justify-center overflow-hidden whitespace-nowrap bg-teak-600/50 p-1">
                {qrCode}
              </div>

              <Tooltip showArrow={true} content="Copiar">
                <svg
                  onClick={() => {
                    navigator.clipboard.writeText(qrCode);
                  }}
                  className="absolute right-6 cursor-pointer rounded-lg  bg-teak-600"
                  width="28"
                  height="28"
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
                    {" "}
                    <path
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M19.5 16.5L19.5 4.5L18.75 3.75H9L8.25 4.5L8.25 7.5L5.25 7.5L4.5 8.25V20.25L5.25 21H15L15.75 20.25V17.25H18.75L19.5 16.5ZM15.75 15.75L15.75 8.25L15 7.5L9.75 7.5V5.25L18 5.25V15.75H15.75ZM6 9L14.25 9L14.25 19.5L6 19.5L6 9Z"
                      fill="#b0ac96"
                    ></path>{" "}
                  </g>
                </svg>
              </Tooltip>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
