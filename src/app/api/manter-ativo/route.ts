import { NextResponse } from "next/server";
import { createSupabaseAnonClient } from "@/lib/supabase/anon";

export const dynamic = "force-dynamic";

/**
 * Chamada diária (cron da Vercel, ver vercel.json) que faz uma leitura leve no banco.
 * No plano gratuito, o banco é pausado depois de alguns dias sem uso e o site passa a
 * mostrar "Conteúdo em preparação"; esta leitura mantém o projeto em atividade.
 * Só lê conteúdo já público e não devolve nada dele.
 */
export async function GET() {
  const supabase = createSupabaseAnonClient();
  if (!supabase) return NextResponse.json({ ok: false, motivo: "sem banco" }, { status: 503 });
  const { data, error } = await supabase.rpc("cms_get_published_page", { p_slug: "inicio" });
  const ok = !error && data !== null;
  return NextResponse.json(
    { ok },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
