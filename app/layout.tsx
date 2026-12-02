import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Archivo, IBM_Plex_Mono, Inter, JetBrains_Mono } from "next/font/google";
import { SimProvider } from "@/components/SimProvider";
import { SiteNav } from "@/components/SiteNav";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
});

const jetMono = JetBrains_Mono({
  variable: "--font-jet",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Promenada Nibiru 2027 · EPS On-Sale Engine",
  description:
    "Un on-sale nu e o pagină de checkout, e un eveniment de infrastructură. Fluxul fanului plus consola operatorului, pe același motor.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ro">
      <body
        className={`${archivo.variable} ${inter.variable} ${plexMono.variable} ${jetMono.variable}`}
      >
        <SimProvider>
          <SiteNav />
          {children}
        </SimProvider>
        <Analytics />
      </body>
    </html>
  );
}
