import type { EventoEnviado, EventoMedicao } from "@/modules/medicao/schema";

/**
 * Envio de eventos de medição a partir do navegador. Sem cookies e sem dado pessoal.
 * O identificador de visita (aleatório, só desta aba) é incluído apenas quando a
 * pessoa escolheu "Aceitar medição" no aviso de cookies.
 */
const CHAVE_VISITA = "jc_visita";
const CHAVE_ORIGEM = "jc_origem";

function autorizouMedicao(): boolean {
  const valor = document.cookie
    .split("; ")
    .find((c) => c.startsWith("jc_cookies="))
    ?.split("=")[1];
  return valor ? decodeURIComponent(valor).split(":")[1] === "medicao" : false;
}

function visita(): string | undefined {
  if (!autorizouMedicao()) return undefined;
  try {
    let id = sessionStorage.getItem(CHAVE_VISITA);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(CHAVE_VISITA, id);
    }
    return id;
  } catch {
    return undefined;
  }
}

/** Origem da visita (site de onde veio e campanha), lida uma vez por aba. */
function origemDaVisita(): Pick<
  EventoEnviado,
  "referencia" | "utmSource" | "utmMedium" | "utmCampaign"
> {
  try {
    const guardada = sessionStorage.getItem(CHAVE_ORIGEM);
    if (guardada) return JSON.parse(guardada);
    const q = new URLSearchParams(location.search);
    let referencia: string | undefined;
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : "";
      referencia = host && host !== location.hostname ? host.slice(0, 120) : undefined;
    } catch {
      referencia = undefined;
    }
    const origem = {
      referencia,
      utmSource: q.get("utm_source")?.slice(0, 80) || undefined,
      utmMedium: q.get("utm_medium")?.slice(0, 80) || undefined,
      utmCampaign: q.get("utm_campaign")?.slice(0, 80) || undefined,
    };
    sessionStorage.setItem(CHAVE_ORIGEM, JSON.stringify(origem));
    return origem;
  } catch {
    return {};
  }
}

export function medir(evento: EventoMedicao, extra: { passo?: number; origem?: string } = {}) {
  if (typeof window === "undefined" || navigator.webdriver) return;
  const corpo: EventoEnviado = {
    evento,
    caminho: location.pathname.slice(0, 200),
    ...extra,
    ...origemDaVisita(),
    dispositivo: matchMedia("(max-width: 767px)").matches ? "celular" : "computador",
    visita: visita(),
  };
  const dados = JSON.stringify(corpo);
  try {
    if (!navigator.sendBeacon?.("/api/medir", new Blob([dados], { type: "text/plain" })))
      void fetch("/api/medir", { method: "POST", body: dados, keepalive: true });
  } catch {
    // Medição nunca interrompe a navegação.
  }
}
