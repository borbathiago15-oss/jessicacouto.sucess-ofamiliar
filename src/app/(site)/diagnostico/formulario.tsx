"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Botao, campoClasses } from "@/components/ui";
import { medir } from "@/lib/medicao";
import {
  faltaResponder,
  indiceDePreparo,
  mapaDeTemas,
  type FormularioPublico,
  type PreviaDiagnostico,
  type Respostas,
} from "@/modules/diagnostico/schema";
import { enviarDiagnostico, previaDoDiagnostico, type EstadoDiagnostico } from "./actions";
import { CartaoIndice, Regua, Resultado, SeloLeitura } from "./resultado";

const rotulo = "grid gap-1 text-[14px] font-semibold";

export function FormularioDiagnostico({ f }: { f: FormularioPublico }) {
  const [estado, acao, enviando] = useActionState<EstadoDiagnostico, FormData>(enviarDiagnostico, {
    status: "inicial",
  });
  const [passo, setPasso] = useState(0);
  const [respostas, setRespostas] = useState<Respostas>({});
  const [aberta, setAberta] = useState("");
  const [inicio, setInicio] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [previa, setPrevia] = useState<PreviaDiagnostico | null>(null);

  const total = f.perguntas.length;
  const enviado = estado.status === "pronto";

  // Funil do diagnóstico: começou, chegou a cada pergunta, chegou ao cadastro, enviou.
  useEffect(() => {
    medir("diagnostico_inicio");
  }, []);
  useEffect(() => {
    if (passo > 0)
      medir(passo < total ? "diagnostico_passo" : "diagnostico_cadastro", { passo: passo + 1 });
  }, [passo, total]);
  useEffect(() => {
    if (enviado) medir("diagnostico_enviado");
  }, [enviado]);

  // Ao chegar ao cadastro, busca a prévia (nível de cada tema) para mostrar na hora.
  const noCadastro = passo >= total;
  useEffect(() => {
    if (!noCadastro) return;
    let ativo = true;
    previaDoDiagnostico(f.versao, respostas).then((p) => {
      if (ativo) setPrevia(p);
    });
    return () => {
      ativo = false;
    };
    // As respostas não mudam enquanto a pessoa está no cadastro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noCadastro, f.versao]);
  const temasPrevia = previa ? mapaDeTemas(previa.temas) : [];
  const indicePrevia = previa ? indiceDePreparo(previa.temas) : null;

  if (estado.status === "pronto") return <Resultado r={estado.resultado} />;

  const naPergunta = passo < total;
  const p = naPergunta ? f.perguntas[passo]! : null;

  const marcar = (instante: number, chave: string, valor: string, tipo: string, max?: number) => {
    if (!inicio) setInicio(instante);
    setAviso(null);
    setRespostas((r) => {
      const atual = r[chave] ?? [];
      if (tipo === "escolha") return { ...r, [chave]: [valor] };
      if (atual.includes(valor)) return { ...r, [chave]: atual.filter((v) => v !== valor) };
      if (max && atual.length >= max) return r;
      return { ...r, [chave]: [...atual, valor] };
    });
  };

  const avancar = () => {
    if (p && p.tipo !== "aberta" && !respostas[p.chave]?.length) {
      setAviso("Escolha uma opção para continuar.");
      return;
    }
    setAviso(null);
    setPasso((n) => n + 1);
  };

  return (
    <div className="grid max-w-[46rem] gap-6">
      <div className="grid gap-2">
        <div className="text-mudo flex justify-between text-sm">
          <span>
            {naPergunta ? `Pergunta ${passo + 1} de ${total}` : "Para receber a sua leitura"}
          </span>
          <span aria-hidden="true">{Math.round((Math.min(passo, total) / total) * 100)}%</span>
        </div>
        <div
          className="bg-linho h-1.5 overflow-hidden rounded-full"
          role="progressbar"
          aria-label="Progresso do diagnóstico"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.min(passo, total)}
        >
          <div
            className="bg-terra h-full transition-[width]"
            style={{ width: `${(Math.min(passo, total) / total) * 100}%` }}
          />
        </div>
      </div>

      {p ? (
        <fieldset className="grid min-w-0 gap-4 border-0 p-0" key={p.chave}>
          <legend className="font-display mb-1 text-[clamp(1.6rem,3.4vw,2.3rem)] leading-tight font-medium">
            {p.texto}
          </legend>
          {p.ajuda ? <p className="text-mudo m-0">{p.ajuda}</p> : null}
          {p.tipo === "aberta" ? (
            <label className={rotulo}>
              <span className="sr-only">{p.texto}</span>
              <textarea
                className={campoClasses}
                rows={3}
                maxLength={500}
                value={aberta}
                onChange={(e) => {
                  if (!inicio) setInicio(e.timeStamp);
                  setAberta(e.target.value);
                }}
              />
              <span className="text-mudo text-xs font-normal">{aberta.length}/500</span>
            </label>
          ) : (
            <div className="grid gap-2" data-testid="diagnostico-opcoes">
              {p.opcoes?.map((o) => {
                const marcado = respostas[p.chave]?.includes(o.valor) ?? false;
                const cheio =
                  p.tipo === "multipla" &&
                  !marcado &&
                  (respostas[p.chave]?.length ?? 0) >= (p.max ?? 99);
                return (
                  <label
                    key={o.valor}
                    className={
                      marcado
                        ? "border-terra bg-blush flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3"
                        : "border-linho bg-papel hover:border-champanhe flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3"
                    }
                  >
                    <input
                      type={p.tipo === "escolha" ? "radio" : "checkbox"}
                      name={`p-${p.chave}`}
                      className="accent-terra mt-1"
                      checked={marcado}
                      disabled={cheio}
                      onChange={(e) => marcar(e.timeStamp, p.chave, o.valor, p.tipo, p.max)}
                    />
                    <span>{o.rotulo}</span>
                  </label>
                );
              })}
            </div>
          )}
          {aviso ? (
            <p role="status" className="text-critico m-0 text-sm">
              {aviso}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            {passo > 0 ? (
              <Botao type="button" variante="secundario" onClick={() => setPasso((n) => n - 1)}>
                Voltar
              </Botao>
            ) : null}
            <Botao type="button" onClick={avancar}>
              {p.tipo === "aberta" && !aberta ? "Pular e continuar" : "Continuar"}
            </Botao>
          </div>
        </fieldset>
      ) : (
        <form
          action={acao}
          className="grid gap-4"
          onSubmit={(e) => {
            const falta = faltaResponder(f, respostas);
            if (falta) {
              e.preventDefault();
              setAviso(`Falta responder: ${falta}`);
              return;
            }
            // Tempo entre a primeira resposta e o envio (o servidor recusa envios instantâneos).
            const campo = e.currentTarget.elements.namedItem("duracao");
            if (campo instanceof HTMLInputElement)
              campo.value = String(Math.round(e.timeStamp - inicio));
          }}
        >
          {temasPrevia.length ? (
            <section
              aria-labelledby="previa"
              data-testid="diagnostico-previa"
              className="grid gap-5 pb-2"
            >
              <div className="grid gap-1">
                <h2
                  id="previa"
                  className="font-display m-0 text-[clamp(1.6rem,3.4vw,2.3rem)] leading-tight font-medium"
                >
                  O seu retrato inicial
                </h2>
                <p className="text-mudo m-0 text-[15px]">
                  Onde a sua família está hoje em cada tema, pelas suas respostas.
                </p>
              </div>
              {indicePrevia ? <CartaoIndice indice={indicePrevia} /> : null}
              <ul className="border-linho m-0 grid list-none border-t p-0">
                {temasPrevia.map((t) => (
                  <li
                    key={t.dimensao}
                    className="border-linho grid items-center gap-2 border-b py-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] sm:gap-6"
                  >
                    <b className="font-display text-lg font-semibold">{t.dimensao}</b>
                    <Regua nivel={t.nivel} />
                    <SeloLeitura nivel={t.nivel} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <h2 className="font-display m-0 text-[clamp(1.6rem,3.4vw,2.3rem)] leading-tight font-medium">
            {temasPrevia.length ? "Receba a leitura completa" : "Para onde envio a sua leitura?"}
          </h2>
          {temasPrevia.length ? (
            <p className="text-mudo m-0 max-w-[60ch] text-[15px]">
              Por que cada ponto importa, o que fazer em cada tema e as prioridades para os próximos
              90 dias, com opção de salvar em PDF.
            </p>
          ) : null}
          <input type="hidden" name="versao" value={f.versao} />
          <input type="hidden" name="respostas" value={JSON.stringify(respostas)} />
          <input type="hidden" name="aberta" value={aberta} />
          <input type="hidden" name="duracao" defaultValue="0" />
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
            <label>
              Site
              <input name="site" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>
          <label htmlFor="d-nome" className={rotulo}>
            Seu nome
            <input
              id="d-nome"
              name="nome"
              className={campoClasses}
              required
              maxLength={200}
              autoComplete="name"
            />
          </label>
          <label htmlFor="d-email" className={rotulo}>
            E-mail
            <input
              id="d-email"
              name="email"
              type="email"
              className={campoClasses}
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
          <label htmlFor="d-empresa" className={rotulo}>
            Nome da empresa da família
            <input
              id="d-empresa"
              name="empresa"
              className={campoClasses}
              required
              minLength={2}
              maxLength={200}
              autoComplete="organization"
            />
          </label>
          <label htmlFor="d-fone" className={rotulo}>
            Telefone ou WhatsApp (opcional)
            <input
              id="d-fone"
              name="telefone"
              className={campoClasses}
              maxLength={40}
              autoComplete="tel"
            />
          </label>
          <label className="flex items-start gap-2 text-[14px]">
            <input type="checkbox" name="contato" defaultChecked className="accent-terra mt-1" />
            <span>Aceito que a Jéssica entre em contato para conversar sobre o resultado.</span>
          </label>
          <label className="flex items-start gap-2 text-[14px]">
            <input type="checkbox" name="novidades" className="accent-terra mt-1" />
            <span>Quero receber conteúdos e novidades da JC (opcional).</span>
          </label>
          <p className="text-mudo m-0 text-[13px]">
            Suas respostas são confidenciais e tratadas conforme a{" "}
            <Link href="/privacidade" className="text-terra-texto underline">
              Política de Privacidade
            </Link>
            . O diagnóstico não é avaliação psicológica, jurídica nem contábil.
          </p>
          {aviso || estado.status === "erro" ? (
            <p role="status" className="text-critico m-0 text-sm" data-testid="diagnostico-aviso">
              {aviso ?? (estado.status === "erro" ? estado.mensagem : "")}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Botao type="button" variante="secundario" onClick={() => setPasso(total - 1)}>
              Voltar
            </Botao>
            <Botao type="submit" disabled={enviando}>
              {enviando ? "Enviando..." : "Ver o meu resultado"}
            </Botao>
          </div>
        </form>
      )}
    </div>
  );
}
