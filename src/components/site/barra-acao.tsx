"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { botaoClasses } from "@/components/ui";

// Onde a pessoa já está respondendo ou lendo um texto legal, a barra só atrapalha.
const SEM_BARRA = ["/diagnostico", "/privacidade", "/responder"];

function IconeWhatsapp({ tamanho = "size-[22px]" }: { tamanho?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.3 18.6z" />
      <path d="M9.2 8.8c.2 2.4 1.9 4.6 4.5 5.4l1.1-1.1 1.8.9-.4 1.5c-3.6.2-7-3.2-6.9-6.9l1.5-.4.9 1.8z" />
    </svg>
  );
}

/**
 * Barra fixa no rodapé, só no celular: a ação principal e o WhatsApp ficam sempre à mão
 * (no celular o botão do cabeçalho não aparece).
 */
export function BarraAcao({ whatsapp }: { whatsapp?: string }) {
  const rota = usePathname();
  if (SEM_BARRA.some((r) => rota === r || rota.startsWith(`${r}/`))) return null;
  return (
    <>
      {/* Em telas maiores, o WhatsApp fica num botão flutuante no canto. */}
      {whatsapp ? (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          data-origem="flutuante"
          className="bg-terra-texto text-porcelana hover:bg-terra-escuro fixed right-6 bottom-6 z-20 hidden items-center gap-2 rounded-full py-3 pr-5 pl-4 text-[14.5px] font-semibold no-underline shadow-[0_10px_28px_rgba(10,42,32,.28)] sm:inline-flex print:hidden"
        >
          <IconeWhatsapp />
          Conversar no WhatsApp
        </a>
      ) : null}
      <nav
        aria-label="Ações rápidas"
        className="border-linho bg-porcelana fixed inset-x-0 bottom-0 z-20 flex items-center gap-2 border-t px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] sm:hidden print:hidden"
      >
        <Link href="/diagnostico" className={`${botaoClasses()} min-w-0 flex-1`}>
          Fazer o diagnóstico
        </Link>
        {whatsapp ? (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Conversar no WhatsApp"
            className="border-terra-texto text-terra-texto grid size-[46px] shrink-0 place-items-center rounded-full border"
          >
            <IconeWhatsapp />
          </a>
        ) : null}
      </nav>
    </>
  );
}
