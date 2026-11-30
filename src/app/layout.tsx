import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";
import { publicEnv } from "@/lib/env/public";
import "./globals.css";

// Fontes baixadas no build e servidas pelo próprio site (sem chamadas ao Google em produção).
// Títulos: serifa editorial e institucional. Texto, botões e navegação: Inter.
const titulos = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-titulos",
  display: "swap",
});
const texto = Inter({ subsets: ["latin"], variable: "--font-texto", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "JC | Sucessão de Sucesso",
    template: "%s · JC | Sucessão de Sucesso",
  },
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
  // Prévia de compartilhamento (WhatsApp, LinkedIn): a imagem vem de opengraph-image.tsx.
  openGraph: { type: "website", locale: "pt_BR", siteName: "JC | Sucessão de Sucesso" },
  twitter: { card: "summary_large_image" },
  // Não indexar até o lançamento aprovado: só o ambiente de produção libera os buscadores.
  robots:
    publicEnv.NEXT_PUBLIC_APP_ENV === "production"
      ? { index: true, follow: true }
      : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulos.variable} ${texto.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
