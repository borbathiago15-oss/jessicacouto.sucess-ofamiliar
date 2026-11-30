import Link from "next/link";
import { Newsletter } from "@/components/site/newsletter";
import type { ReactNode } from "react";
import { BannerCookies } from "@/components/site/banner-cookies";
import { BarraAcao } from "@/components/site/barra-acao";
import { Cabecalho } from "@/components/site/cabecalho";
import { Medicao } from "@/components/site/medicao";
import { Monograma } from "@/components/ui";
import { buscarPaginaPublicada } from "@/modules/cms/queries";
import { PAGINAS_SITE, whatsappDaPagina } from "@/modules/cms/schema";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  // O WhatsApp da barra do celular é o mesmo publicado em "Vamos conversar".
  const contato = await buscarPaginaPublicada("contato");
  const whatsapp = contato ? whatsappDaPagina(contato.conteudo) : undefined;
  // Artigos entram no menu antes de "Vamos conversar".
  const paginas = PAGINAS_SITE.filter((p) => p.menu).map((p) => ({
    chave: p.slug,
    rota: p.rota,
    nome: p.nome,
  }));
  const menu = [
    ...paginas.filter((p) => p.chave !== "contato"),
    { chave: "artigos", rota: "/artigos", nome: "Artigos" },
    ...paginas.filter((p) => p.chave === "contato"),
  ];
  return (
    // A página ocupa sempre a tela inteira: o rodapé fica no pé da tela mesmo com pouco conteúdo.
    <div className="tema-site flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="bg-papel sr-only z-50 rounded-lg px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 print:hidden"
      >
        Pular para o conteúdo
      </a>
      <Cabecalho menu={menu} />
      <main
        id="conteudo"
        className="site-principal mx-auto w-full max-w-[1240px] flex-1 px-[max(16px,env(safe-area-inset-left,0px))] pt-10 pb-28 print:max-w-none print:p-0"
      >
        {children}
      </main>
      <footer className="bg-terra-texto text-porcelana print:hidden">
        <div className="mx-auto max-w-[1240px] px-[max(16px,env(safe-area-inset-left,0px))] py-14">
          <Newsletter />
        </div>
        <div className="border-porcelana/15 border-t">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-5 px-[max(16px,env(safe-area-inset-left,0px))] py-7 pb-28 text-sm sm:pb-24">
            <span className="flex items-center gap-3">
              <Monograma tamanho={40} claro />
              <span className="grid leading-tight">
                <b className="font-display text-base font-semibold">Sucessão de Sucesso</b>
                <span className="text-blush text-[13px]">
                  Jéssica Couto · Empresas que continuam gerações
                </span>
              </span>
            </span>
            {/* Dados da empresa: provisórios (XXX) até a Jéssica informar os definitivos. */}
            <p className="text-blush m-0 basis-full text-[13px] sm:order-last">
              Cidade: XXX · E-mail: XXX · CNPJ: XXX
            </p>
            <nav aria-label="Privacidade" className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/privacidade" className="text-porcelana underline">
                Política de Privacidade
              </Link>
              <Link href="/privacidade/solicitacao" className="text-porcelana underline">
                Seus direitos sobre os dados
              </Link>
              <Link href="/portal" className="text-porcelana underline">
                Portal do cliente
              </Link>
            </nav>
          </div>
        </div>
      </footer>
      <BarraAcao whatsapp={whatsapp} />
      <BannerCookies />
      <Medicao />
    </div>
  );
}
