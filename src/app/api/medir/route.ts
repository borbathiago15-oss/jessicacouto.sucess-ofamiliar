import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAnonClient } from "@/lib/supabase/anon";
import { eventoSchema } from "@/modules/medicao/schema";

/**
 * Recebe um evento de medição do site e grava pela função validada do banco.
 * Responde sempre 204: medição nunca pode atrapalhar a navegação nem revelar erro.
 */
export async function POST(request: NextRequest) {
  const vazio = new NextResponse(null, { status: 204 });
  let corpo: unknown;
  try {
    corpo = JSON.parse((await request.text()).slice(0, 2000));
  } catch {
    return vazio;
  }
  const evento = eventoSchema.safeParse(corpo);
  if (!evento.success) return vazio;

  const supabase = createSupabaseAnonClient();
  if (!supabase) return vazio;
  const e = evento.data;
  await supabase.rpc("site_event_log", {
    p_event: e.evento,
    p_path: e.caminho,
    p_step: e.passo ?? null,
    p_origin: e.origem ?? null,
    p_referrer_host: e.referencia ?? null,
    p_utm_source: e.utmSource ?? null,
    p_utm_medium: e.utmMedium ?? null,
    p_utm_campaign: e.utmCampaign ?? null,
    p_device: e.dispositivo ?? null,
    p_visit: e.visita ?? null,
  });
  return vazio;
}
