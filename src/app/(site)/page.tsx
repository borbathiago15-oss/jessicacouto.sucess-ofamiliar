import type { Metadata } from "next";
import { Blocos, ConteudoEmPreparacao } from "@/components/site/blocos";
import { buscarPaginaPublicada } from "@/modules/cms/queries";
import { descricaoDaPagina } from "@/modules/cms/schema";

// Conteúdo vem do CMS; revalida periodicamente e imediatamente ao publicar.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const pagina = await buscarPaginaPublicada("inicio");
  return {
    title: { absolute: "JC | Sucessão de Sucesso" },
    description: pagina ? descricaoDaPagina(pagina.conteudo) : undefined,
  };
}

export default async function InicioPage() {
  const pagina = await buscarPaginaPublicada("inicio");
  return pagina ? <Blocos blocos={pagina.conteudo.blocos} /> : <ConteudoEmPreparacao />;
}
