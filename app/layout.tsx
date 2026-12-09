import "@/styles/globals.css";

import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { Providers } from "./providers";
import localFont from "next/font/local";

const pixelFont = localFont({ src: "../public/fonts/PixAntiqua.ttf" });

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s - ${siteConfig.name}`,
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body
        className={`fontSans.variable bg-background font-sans antialiased ${pixelFont.className}`}
      >
        <Providers themeProps={{ attribute: "class", defaultTheme: "dark" }}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
