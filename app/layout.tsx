import "@/styles/globals.css";

import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { Providers } from "./providers";
import CookieConsent from "@/components/cookies/CookieConsent";
import SupportChat from "@/components/chat/SupportChat";
import TrackingPixels from "@/components/marketing/TrackingPixels";
import VisitTracker from "@/components/marketing/VisitTracker";
import localFont from "next/font/local";

const pixelFont = localFont({ src: "../public/fonts/PixAntiqua.ttf" });

export const metadata: Metadata = {
  verification: {
    google: "hOlV_znuxkma1Fi-BJZbsPOTCbw1NaVdpOBQ5yRtJHo",
  },
  title: {
    default: siteConfig.name,
    template: `%s - ${siteConfig.name}`,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/icone-gauford-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head />
      <body
        className={`fontSans.variable bg-background font-sans antialiased ${pixelFont.className}`}
      >
        <Providers themeProps={{ attribute: "class", defaultTheme: "dark" }}>
          {children}
          <CookieConsent />
          <TrackingPixels />
          <VisitTracker />
          <SupportChat />        </Providers>
      </body>
    </html>
  );
}
