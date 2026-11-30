"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { medir } from "@/lib/medicao";
import { eventoDoLink, origemDoClique } from "@/modules/medicao/schema";

/**
 * Medição do site público: uma página vista a cada navegação e os cliques nas
 * chamadas (diagnóstico, WhatsApp, conversa). Não desenha nada na tela.
 */
export function Medicao() {
  const rota = usePathname();

  useEffect(() => {
    medir("pagina");
  }, [rota]);

  useEffect(() => {
    const aoClicar = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      const evento = link ? eventoDoLink(link.getAttribute("href") ?? "") : null;
      if (!link || !evento) return;
      medir(evento, {
        origem: origemDoClique({
          barra: !!link.closest('nav[aria-label="Ações rápidas"]'),
          cabecalho: !!link.closest("header"),
          rodape: !!link.closest("footer"),
        }),
      });
    };
    document.addEventListener("click", aoClicar);
    return () => document.removeEventListener("click", aoClicar);
  }, []);

  return null;
}
