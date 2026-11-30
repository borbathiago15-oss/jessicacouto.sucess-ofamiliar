"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { botaoClasses } from "@/components/ui";

// Onde a pessoa já está respondendo ou lendo um texto legal, a barra só atrapalha.
const SEM_BARRA = ["/diagnostico", "/privacidade", "/responder"];

/**
 * Barra fixa no rodapé, só no celular: a ação principal e o WhatsApp ficam sempre à mão
 * (no celular o botão do cabeçalho não aparece).
 */
export function BarraAcao({ whatsapp }: { whatsapp?: string }) {
  const rota = usePathname();
  if (SEM_BARRA.some((r) => rota === r || rota.startsWith(`${r}/`))) return null;
  return (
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
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-[22px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.3 18.6z" />
            <path d="M9.2 8.8c.2 2.4 1.9 4.6 4.5 5.4l1.1-1.1 1.8.9-.4 1.5c-3.6.2-7-3.2-6.9-6.9l1.5-.4.9 1.8z" />
          </svg>
        </a>
      ) : null}
    </nav>
  );
}
