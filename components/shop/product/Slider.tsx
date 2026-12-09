"use client";

import { KakeleCoin } from "@/types";
import { Slider } from "@nextui-org/react";
import Image from "next/image";

interface ComponentProps {
  className?: string;
  item: KakeleCoin;
  value: number;
  maxValue: number;
  setValue: (value: any) => void;
}

export default function GenericProductSlider({
  item,
  value,
  className,
  setValue,
  maxValue,
}: ComponentProps) {
  return (
    <Slider
      color="warning"
      step={100}
      maxValue={maxValue}
      minValue={100}
      defaultValue={500}
      value={value}
      onChange={setValue}
      showTooltip={true}
      aria-label={item.name + " slider"}
      className={`relative mr-10 ${className}`}
      startContent={
        <div
          onClick={() =>
            setValue((prev: number) => (prev >= 200 ? prev - 100 : 100))
          }
          className="flex flex-row items-center justify-center text-center"
        >
          <div className="flex h-6 items-center justify-center rounded-full bg-red-500/50 px-2 text-2xl text-white">
            <Image
              className="cursor-pointer"
              src={item.iconURL}
              width={40}
              height={40}
              alt=""
            />
          </div>
        </div>
      }
      endContent={
        <div
          onClick={() =>
            setValue((prev: number) =>
              prev <= 30000 - 100 ? prev + 100 : 30000,
            )
          }
          className="flex flex-row items-center justify-center text-center"
        >
          <div className="flex h-6 items-center justify-center rounded-full bg-blue-500/50 px-2 text-2xl text-white">
            <Image
              className="cursor-pointer"
              src={item.iconURL}
              width={40}
              height={40}
              alt=""
            />
          </div>
        </div>
      }
    />
  );
}

export function GenericProductSliderSkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <Slider
      isDisabled
      color="warning"
      step={100}
      maxValue={1000}
      minValue={100}
      defaultValue={500}
      value={500}
      className={`relative mr-10 ${className}`}
    />
  );
}
