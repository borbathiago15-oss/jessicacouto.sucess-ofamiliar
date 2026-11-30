import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env/public";
import { listarArtigosPublicados } from "@/modules/cms/queries";
import { PAGINAS_SITE } from "@/modules/cms/schema";

export const revalidate = 3600;

/** Mapa do site: páginas institucionais, diagnóstico e artigos publicados. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (rota: string) => new URL(rota, publicEnv.NEXT_PUBLIC_SITE_URL).toString();
  const artigos = await listarArtigosPublicados();
  return [
    ...PAGINAS_SITE.map((p) => ({ url: url(p.rota) })),
    { url: url("/diagnostico") },
    { url: url("/artigos") },
    ...artigos.map((a) => ({ url: url(`/artigos/${a.slug}`) })),
  ];
}
