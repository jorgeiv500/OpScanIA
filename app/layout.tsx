import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OpScanIA · OCR asistido por IA",
  description:
    "Pipeline de OCR con DeepSeek-OCR y OpenAI para clasificar documentos, generar markdown y conversar con el contexto extraído.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-zinc-100 text-zinc-950 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
