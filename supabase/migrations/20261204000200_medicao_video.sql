-- =============================================================================
-- Medição do site: novo evento "video_inicio" (a pessoa deu play num vídeo).
-- =============================================================================

alter table public.site_events drop constraint site_events_event_check;
alter table public.site_events add constraint site_events_event_check check (event in (
  'pagina', 'clique_diagnostico', 'clique_whatsapp', 'clique_conversa',
  'diagnostico_inicio', 'diagnostico_passo', 'diagnostico_cadastro',
  'diagnostico_enviado', 'newsletter', 'video_inicio'));

create or replace function public.site_event_log(
  p_event text,
  p_path text,
  p_step integer default null,
  p_origin text default null,
  p_referrer_host text default null,
  p_utm_source text default null,
  p_utm_medium text default null,
  p_utm_campaign text default null,
  p_device text default null,
  p_visit uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text := left(btrim(coalesce(p_path, '')), 200);
begin
  if p_event is null or p_event not in (
       'pagina', 'clique_diagnostico', 'clique_whatsapp', 'clique_conversa',
       'diagnostico_inicio', 'diagnostico_passo', 'diagnostico_cadastro',
       'diagnostico_enviado', 'newsletter', 'video_inicio') then
    raise exception 'Evento desconhecido.' using errcode = '22023';
  end if;
  if v_path = '' or left(v_path, 1) <> '/' then
    raise exception 'Caminho inválido.' using errcode = '22023';
  end if;

  -- Limite contra abuso: acima disso, o evento é descartado em silêncio.
  if (select count(*) from public.site_events where occurred_at > now() - interval '1 minute') >= 600 then
    return;
  end if;

  insert into public.site_events
    (event, path, step, origin, referrer_host, utm_source, utm_medium, utm_campaign, device, visit_id)
  values (
    p_event,
    v_path,
    case when p_step between 1 and 30 then p_step::smallint end,
    nullif(left(btrim(coalesce(p_origin, '')), 40), ''),
    nullif(left(lower(btrim(coalesce(p_referrer_host, ''))), 120), ''),
    nullif(left(btrim(coalesce(p_utm_source, '')), 80), ''),
    nullif(left(btrim(coalesce(p_utm_medium, '')), 80), ''),
    nullif(left(btrim(coalesce(p_utm_campaign, '')), 80), ''),
    case when p_device in ('celular', 'computador') then p_device end,
    p_visit
  );
end;
$$;
