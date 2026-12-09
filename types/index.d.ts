import { SVGProps } from "react";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

export interface GenericProduct {
  title: string;
  img: string;
  href: string;
  disabled?: boolean;
}

export interface KakeleCoin {
  name: string;
  amount: number;
  price: number;
  iconURL: string;
}
