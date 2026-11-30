"use client";

import { useState, type ReactNode } from "react";
import { medir } from "@/lib/medicao";

/**
 * Vídeo do YouTube que só carrega depois do clique: até lá, nenhum contato com o
 * YouTube (nem cookie, nem peso na página). Usa o endereço "nocookie" do player.
 */
export function PlayerVideo({
  id,
  titulo,
  capa,
  duracao,
}: {
  id: string;
  titulo: string;
  /** Imagem de capa já pronta (vem do servidor). */
  capa: ReactNode;
  duracao?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const link = `https://youtu.be/${id}`;

  return (
    <div className="grid gap-3">
      <div className="bg-terra-texto relative aspect-video w-full overflow-hidden rounded-[14px]">
        {aberto ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={titulo}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setAberto(true);
              medir("video_inicio");
            }}
            className="group absolute inset-0 grid size-full cursor-pointer place-items-center border-0 bg-transparent p-0"
          >
            {capa}
            <span className="bg-terra-texto/25 absolute inset-0" aria-hidden="true" />
            <span className="bg-porcelana text-terra-texto relative grid size-[72px] place-items-center rounded-full transition-transform group-hover:scale-105 motion-reduce:transition-none">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="ml-1 size-7"
                fill="currentColor"
              >
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
            </span>
            <span className="sr-only">Assistir ao vídeo: {titulo}</span>
            {duracao ? (
              <span className="bg-terra-escuro text-porcelana absolute right-3 bottom-3 rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold">
                {duracao}
              </span>
            ) : null}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px]">
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2500);
            } catch {
              // Sem acesso à área de transferência: o link ao lado continua disponível.
            }
          }}
          className="text-terra-texto cursor-pointer border-0 bg-transparent p-0 font-semibold underline"
        >
          Copiar link do vídeo
        </button>
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-terra-texto font-semibold underline"
        >
          Abrir no YouTube
        </a>
        <span role="status" className="text-mudo">
          {copiado ? "Link copiado." : ""}
        </span>
      </div>
    </div>
  );
}
