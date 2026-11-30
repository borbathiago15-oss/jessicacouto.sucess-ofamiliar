import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Blocos, ConteudoEmPreparacao } from "@/components/site/blocos";
import { buscarPaginaPublicada } from "@/modules/cms/queries";
import { descricaoDaPagina, PAGINAS_SITE, paginaPorSlug } from "@/modules/cms/schema";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  // Início e Guias têm rotas próprias (a de Guias inclui o cadastro do material).
  return PAGINAS_SITE.filter((p) => !["inicio", "guias"].includes(p.slug)).map((p) => ({
    slug: p.slug,
  }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const definicao = paginaPorSlug(slug);
  if (!definicao) return { title: "Página" };
  const pagina = await buscarPaginaPublicada(slug);
  return {
    title: definicao.nome,
    description: pagina ? descricaoDaPagina(pagina.conteudo) : undefined,
  };
}

export default async function PaginaSite({ params }: Props) {
  const { slug } = await params;
  const definicao = paginaPorSlug(slug);
  if (!definicao || slug === "inicio" || slug === "guias") notFound();

  const pagina = await buscarPaginaPublicada(slug);
  if (!pagina) return <ConteudoEmPreparacao />;

  const comecaComHero = pagina.conteudo.blocos[0]?.tipo === "hero";
  return (
    <div className="grid gap-10">
      {comecaComHero ? null : (
        <h1 className="font-display text-[clamp(2rem,4.2vw,2.9rem)] leading-[1.08] font-semibold">
          {pagina.titulo}
        </h1>
      )}
      <Blocos blocos={pagina.conteudo.blocos} />
    </div>
  );
}
