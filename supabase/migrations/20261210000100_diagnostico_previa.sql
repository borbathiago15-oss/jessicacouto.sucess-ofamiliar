-- =============================================================================
-- Diagnóstico de Sucessão: prévia do resultado antes do cadastro. Devolve só o nível
-- de cada tema pelas respostas marcadas (e se o tema entra no índice de preparo),
-- sem os textos da leitura e sem gravar nada: não cria pessoa, oportunidade nem
-- registro de resposta. A leitura completa continua saindo só pelo envio com cadastro.
-- =============================================================================

create or replace function public.triage_preview(p_version uuid, p_answers jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c jsonb;
  p jsonb;
  v_vals jsonb;
  v_temas jsonb := '[]'::jsonb;
begin
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 4000 then
    raise exception 'Respostas inválidas.' using errcode = '22023';
  end if;
  select config into c from public.triage_versions where id = p_version and status = 'published';
  if c is null then
    raise exception 'Este diagnóstico não está disponível no momento.' using errcode = '55000';
  end if;

  for p in select * from jsonb_array_elements(c -> 'perguntas') loop
    v_vals := p_answers -> (p ->> 'chave');
    continue when p ->> 'tipo' = 'aberta' or v_vals is null or jsonb_typeof(v_vals) <> 'array';
    v_temas := v_temas || coalesce((
      select jsonb_agg(jsonb_build_object(
               'chave', p ->> 'chave',
               'dimensao', coalesce(p ->> 'dimensao', p ->> 'texto'),
               'nivel', o #>> '{leitura,nivel}',
               'indice', case p ->> 'indice'
                           when 'true' then true
                           when 'false' then false
                           else exists (select 1 from jsonb_array_elements(p -> 'opcoes') x
                                         where x #>> '{leitura,nivel}' = 'estruturado')
                         end) order by n)
        from jsonb_array_elements(p -> 'opcoes') with ordinality as t(o, n)
       where (o ->> 'valor') in (select jsonb_array_elements_text(v_vals)) and o ? 'leitura'), '[]'::jsonb);
  end loop;

  return jsonb_build_object('temas', v_temas);
end;
$$;

revoke execute on function public.triage_preview(uuid, jsonb) from public;
grant execute on function public.triage_preview(uuid, jsonb) to anon, authenticated;
