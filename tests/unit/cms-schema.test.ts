import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  blocoSchema,
  blocoVazio,
  conteudoSchema,
  descricaoDaPagina,
  idDoYoutube,
  linkSchema,
  midiaPathSchema,
  ROTULO_BLOCO,
  whatsappDaPagina,
  type TipoBloco,
} from "@/modules/cms/schema";

describe("conteúdo do seed", () => {
  it("todas as páginas de exemplo do seed seguem o esquema do CMS", () => {
    const seed = readFileSync(
      fileURLToPath(new URL("../../supabase/seed.sql", import.meta.url)),
      "utf8",
    );
    const jsons = [...seed.matchAll(/\$json\$([\s\S]*?)\$json\$|'(\{"blocos":[\s\S]*?\})'/g)].map(
      (m) => m[1] ?? m[2],
    );
    expect(jsons.length).toBeGreaterThanOrEqual(7);
    for (const j of jsons) expect(conteudoSchema.safeParse(JSON.parse(j!)).success).toBe(true);
  });
});

describe("links", () => {
  it.each(["/diagnosticos", "/guias?origem=site", "https://exemplo.test/pagina"])(
    "aceita %s",
    (l) => {
      expect(linkSchema.safeParse(l).success).toBe(true);
    },
  );
  it.each([
    "javascript:alert(1)",
    "//exemplo-malicioso.test",
    "http://exemplo.test",
    "data:text/html,oi",
    "mailto:x@exemplo.test",
    "",
  ])("rejeita %s", (l) => {
    expect(linkSchema.safeParse(l).success).toBe(false);
  });
});

describe("caminho de mídia", () => {
  it("aceita caminho gerado pelo envio", () => {
    expect(
      midiaPathSchema.safeParse("paginas/inicio/3f0c2a1e-4b5d-4c6e-8f90-123456789abc.jpg").success,
    ).toBe(true);
  });
  it.each([
    "../segredo.jpg",
    "paginas/inicio/foto.jpg",
    "paginas/inicio/3f0c2a1e-4b5d-4c6e-8f90-123456789abc.svg",
    "outro/inicio/3f0c2a1e-4b5d-4c6e-8f90-123456789abc.jpg",
  ])("rejeita %s", (p) => {
    expect(midiaPathSchema.safeParse(p).success).toBe(false);
  });
});

describe("blocos novos", () => {
  it.each(Object.keys(ROTULO_BLOCO) as TipoBloco[])(
    "bloco vazio do tipo %s já é válido",
    (tipo) => {
      expect(conteudoSchema.safeParse({ blocos: [blocoVazio(tipo)] }).success).toBe(true);
    },
  );
  it("rejeita bloco de tipo desconhecido", () => {
    expect(conteudoSchema.safeParse({ blocos: [{ tipo: "script", codigo: "x" }] }).success).toBe(
      false,
    );
  });
});

describe("blocos da fase 1 do site", () => {
  it("aceita livro, perguntas, situações e checklist válidos", () => {
    const r = conteudoSchema.safeParse({
      blocos: [
        {
          tipo: "livro",
          titulo: "Livro fictício",
          texto: "Texto fictício.",
          topicos: ["Um", "Dois"],
        },
        { tipo: "faq", titulo: "Perguntas", itens: [{ pergunta: "P?", resposta: "R." }] },
        {
          tipo: "situacoes",
          titulo: "Quando",
          itens: [
            { situacao: "A", resposta: "B" },
            { situacao: "C", resposta: "D" },
          ],
        },
        { tipo: "checklist", titulo: "Lista", grupos: [{ nome: "G", itens: ["I"] }] },
      ],
    });
    expect(r.success).toBe(true);
  });

  it("recusa situações com um item só e perguntas sem resposta", () => {
    expect(
      conteudoSchema.safeParse({
        blocos: [{ tipo: "situacoes", titulo: "Q", itens: [{ situacao: "A", resposta: "B" }] }],
      }).success,
    ).toBe(false);
    expect(
      conteudoSchema.safeParse({
        blocos: [{ tipo: "faq", titulo: "P", itens: [{ pergunta: "P?", resposta: "" }] }],
      }).success,
    ).toBe(false);
  });
});

describe("bloco de contatos", () => {
  const bloco = (href: string) => ({
    tipo: "contatos",
    itens: [{ canal: "email", rotulo: "E-mail", href }],
  });
  it("aceita https, caminho interno e mailto", () => {
    for (const href of ["https://wa.me/550000000000", "/contato", "mailto:pessoa@exemplo.test"]) {
      expect(blocoSchema.safeParse(bloco(href)).success).toBe(true);
    }
  });
  it("recusa javascript:, mailto vazio e canal desconhecido", () => {
    expect(blocoSchema.safeParse(bloco("javascript:alert(1)")).success).toBe(false);
    expect(blocoSchema.safeParse(bloco("mailto:")).success).toBe(false);
    expect(
      blocoSchema.safeParse({
        tipo: "contatos",
        itens: [{ canal: "fax", rotulo: "Fax", href: "/contato" }],
      }).success,
    ).toBe(false);
  });
});

describe("bloco de apresentação", () => {
  it("aceita texto com destaques e sem foto; recusa mais de 4 destaques", () => {
    const base = { tipo: "apresentacao", titulo: "T", paragrafos: ["P"] };
    const lido = blocoSchema.safeParse(base);
    expect(lido.success).toBe(true);
    expect(lido.success && lido.data.tipo === "apresentacao" && lido.data.destaques).toEqual([]);
    const d = { valor: "V", rotulo: "R" };
    expect(blocoSchema.safeParse({ ...base, destaques: [d, d, d, d, d] }).success).toBe(false);
    expect(blocoSchema.safeParse({ ...base, paragrafos: [] }).success).toBe(false);
  });
});

describe("blocos de ritmo da página (frase, jornada, filtro)", () => {
  const etapa = { momento: "Antes", titulo: "T", descricao: "D" };
  it("aceita frase com tom e chamada, jornada e filtro válidos", () => {
    const r = conteudoSchema.safeParse({
      blocos: [
        {
          tipo: "frase",
          texto: "Frase fictícia.",
          tom: "claro",
          cta: { rotulo: "Ir", href: "/x" },
        },
        { tipo: "jornada", titulo: "J", etapas: [etapa, etapa, etapa] },
        { tipo: "filtro", titulo: "F", paraQuem: ["A"], naoEPara: ["B"] },
      ],
    });
    expect(r.success).toBe(true);
  });
  it("recusa tom desconhecido, jornada com uma etapa e filtro sem um dos lados", () => {
    expect(blocoSchema.safeParse({ tipo: "frase", texto: "F", tom: "rosa" }).success).toBe(false);
    expect(blocoSchema.safeParse({ tipo: "jornada", titulo: "J", etapas: [etapa] }).success).toBe(
      false,
    );
    expect(
      blocoSchema.safeParse({ tipo: "filtro", titulo: "F", paraQuem: ["A"], naoEPara: [] }).success,
    ).toBe(false);
  });
  it("a chamada no fim do bloco é opcional e só aceita link seguro", () => {
    const faq = { tipo: "faq", titulo: "P", itens: [{ pergunta: "P?", resposta: "R." }] };
    expect(blocoSchema.safeParse(faq).success).toBe(true);
    expect(
      blocoSchema.safeParse({ ...faq, cta: { rotulo: "Ir", href: "/diagnostico" } }).success,
    ).toBe(true);
    expect(
      blocoSchema.safeParse({ ...faq, cta: { rotulo: "Ir", href: "javascript:alert(1)" } }).success,
    ).toBe(false);
  });
});

describe("descrição e WhatsApp tirados do conteúdo", () => {
  const pagina = (blocos: unknown[]) => conteudoSchema.parse({ blocos });
  it("usa o texto da abertura e corta em palavra inteira, com reticências", () => {
    expect(descricaoDaPagina(pagina([{ tipo: "hero", titulo: "T", texto: "Texto curto." }]))).toBe(
      "Texto curto.",
    );
    const longo = descricaoDaPagina(
      pagina([{ tipo: "hero", titulo: "T", texto: "palavra ".repeat(40).trim() }]),
    )!;
    expect(longo.length).toBeLessThanOrEqual(160);
    expect(longo.endsWith("palavra…")).toBe(true);
  });
  it("sem abertura com texto, não inventa descrição", () => {
    expect(descricaoDaPagina(pagina([{ tipo: "hero", titulo: "T" }]))).toBeUndefined();
    expect(descricaoDaPagina(pagina([{ tipo: "texto", paragrafos: ["P"] }]))).toBeUndefined();
  });
  it("acha o WhatsApp do bloco de contatos e ignora os outros canais", () => {
    const c = pagina([
      {
        tipo: "contatos",
        itens: [
          { canal: "email", rotulo: "E-mail", href: "mailto:pessoa@exemplo.test" },
          { canal: "whatsapp", rotulo: "WhatsApp", href: "https://wa.me/550000000000" },
        ],
      },
    ]);
    expect(whatsappDaPagina(c)).toBe("https://wa.me/550000000000");
    expect(whatsappDaPagina(pagina([{ tipo: "texto", paragrafos: ["P"] }]))).toBeUndefined();
  });
  it("a abertura aceita o formato simples e recusa formato desconhecido", () => {
    expect(blocoSchema.safeParse({ tipo: "hero", titulo: "T", formato: "simples" }).success).toBe(
      true,
    );
    expect(blocoSchema.safeParse({ tipo: "hero", titulo: "T", formato: "video" }).success).toBe(
      false,
    );
  });
});

describe("bloco de vídeo", () => {
  it("lê o identificador dos formatos de link do YouTube", () => {
    for (const url of [
      "https://youtu.be/abcDEF12345",
      "https://www.youtube.com/watch?v=abcDEF12345",
      "https://www.youtube.com/watch?feature=share&v=abcDEF12345",
      "https://youtube.com/shorts/abcDEF12345?si=xyz",
      "https://www.youtube.com/embed/abcDEF12345",
    ])
      expect(idDoYoutube(url)).toBe("abcDEF12345");
  });
  it("recusa outros sites, http e identificador malformado", () => {
    for (const url of [
      "https://exemplo.test/watch?v=abcDEF12345",
      "http://youtu.be/abcDEF12345",
      "https://youtu.be/curto",
      "javascript:alert(1)",
      "https://youtube.com.exemplo.test/watch?v=abcDEF12345",
    ])
      expect(idDoYoutube(url)).toBeNull();
  });
  it("sem link é válido (espaço reservado); com link inválido, não", () => {
    expect(blocoSchema.safeParse({ tipo: "video", titulo: "T" }).success).toBe(true);
    expect(
      blocoSchema.safeParse({ tipo: "video", titulo: "T", url: "https://youtu.be/abcDEF12345" })
        .success,
    ).toBe(true);
    expect(
      blocoSchema.safeParse({ tipo: "video", titulo: "T", url: "https://exemplo.test/v" }).success,
    ).toBe(false);
  });
});
