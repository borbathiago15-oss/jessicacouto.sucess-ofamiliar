import { z } from "zod";

/** Eventos de medição do site público (os mesmos aceitos pelo banco). */
export const EVENTOS_MEDICAO = [
  "pagina",
  "clique_diagnostico",
  "clique_whatsapp",
  "clique_conversa",
  "diagnostico_inicio",
  "diagnostico_passo",
  "diagnostico_cadastro",
  "diagnostico_enviado",
  "newsletter",
  "video_inicio",
] as const;
export type EventoMedicao = (typeof EVENTOS_MEDICAO)[number];

const curto = (max: number) => z.string().trim().max(max).optional();

/**
 * O que o navegador envia. Nada aqui identifica a pessoa: sem IP, sem e-mail.
 * `visita` (aleatório, da aba) só vem quando houve autorização de medição.
 */
export const eventoSchema = z.object({
  evento: z.enum(EVENTOS_MEDICAO),
  caminho: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^\/(?!\/)/, "Caminho interno."),
  passo: z.number().int().min(1).max(30).optional(),
  origem: curto(40),
  referencia: curto(120),
  utmSource: curto(80),
  utmMedium: curto(80),
  utmCampaign: curto(80),
  dispositivo: z.enum(["celular", "computador"]).optional(),
  visita: z.uuid().optional(),
});
export type EventoEnviado = z.infer<typeof eventoSchema>;

/** De onde veio o clique, pelo lugar do link na página. */
export function origemDoClique(lugares: { barra: boolean; cabecalho: boolean; rodape: boolean }) {
  if (lugares.barra) return "barra";
  if (lugares.cabecalho) return "cabecalho";
  if (lugares.rodape) return "rodape";
  return "pagina";
}

/** Classifica um link clicado; null quando não é uma ação medida. */
export function eventoDoLink(href: string): EventoMedicao | null {
  if (/^\/diagnostico(?:[/?#]|$)/.test(href)) return "clique_diagnostico";
  if (/^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//.test(href)) return "clique_whatsapp";
  if (/^\/contato(?:[/?#]|$)/.test(href)) return "clique_conversa";
  return null;
}
