import { describe, expect, it } from "vitest";
import { eventoDoLink, eventoSchema, origemDoClique } from "@/modules/medicao/schema";

describe("medição: o que o navegador pode enviar", () => {
  it("aceita página vista e passo do diagnóstico", () => {
    expect(eventoSchema.safeParse({ evento: "pagina", caminho: "/" }).success).toBe(true);
    expect(
      eventoSchema.safeParse({ evento: "diagnostico_passo", caminho: "/diagnostico", passo: 3 })
        .success,
    ).toBe(true);
  });
  it("recusa evento inventado, caminho externo e identificador que não é uuid", () => {
    expect(eventoSchema.safeParse({ evento: "compra", caminho: "/" }).success).toBe(false);
    expect(eventoSchema.safeParse({ evento: "pagina", caminho: "//exemplo.test" }).success).toBe(
      false,
    );
    expect(
      eventoSchema.safeParse({ evento: "pagina", caminho: "https://exemplo.test" }).success,
    ).toBe(false);
    expect(
      eventoSchema.safeParse({ evento: "pagina", caminho: "/", visita: "pessoa@exemplo.test" })
        .success,
    ).toBe(false);
  });
});

describe("medição: cliques", () => {
  it("classifica os links das chamadas e ignora os demais", () => {
    expect(eventoDoLink("/diagnostico")).toBe("clique_diagnostico");
    expect(eventoDoLink("/diagnostico?origem=x")).toBe("clique_diagnostico");
    expect(eventoDoLink("https://wa.me/550000000000?text=oi")).toBe("clique_whatsapp");
    expect(eventoDoLink("/contato")).toBe("clique_conversa");
    expect(eventoDoLink("/diagnosticos")).toBeNull();
    expect(eventoDoLink("/artigos")).toBeNull();
  });
  it("diz de onde veio o clique", () => {
    expect(origemDoClique({ barra: true, cabecalho: false, rodape: false })).toBe("barra");
    expect(origemDoClique({ barra: false, cabecalho: true, rodape: false })).toBe("cabecalho");
    expect(origemDoClique({ barra: false, cabecalho: false, rodape: false })).toBe("pagina");
  });
});
