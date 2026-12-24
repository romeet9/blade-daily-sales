import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./daily-sales.css";
import "./weft-palette.css";
import { PaletteSwitch } from "./PaletteSwitch";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Daily sales · Blade",
  description: "Order to cash — Daily sales",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${geistMono.variable}`}>
      <body>
        {children}
        <PaletteSwitch />
      </body>
    </html>
  );
}
