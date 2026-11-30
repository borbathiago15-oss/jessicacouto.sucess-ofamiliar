-- =============================================================================
-- Medição do site público: eventos anônimos de navegação e do funil do diagnóstico
-- (página vista, clique na chamada, passo do questionário, envio). Não guarda IP,
-- e-mail nem identificador de pessoa. O identificador de visita (aleatório, da aba)
-- só é gravado quando o visitante autorizou a medição no aviso de cookies.
-- O público só usa a função validada; não lê nem grava a tabela.
-- =============================================================================

create table public.site_events (
  id            bigint generated always as identity primary key,
  occurred_at   timestamptz not null default now(),
  event         text not null check (event in (
                  'pagina', 'clique_diagnostico', 'clique_whatsapp', 'clique_conversa',
                  'diagnostico_inicio', 'diagnostico_passo', 'diagnostico_cadastro',
                  'diagnostico_enviado', 'newsletter')),
  path          text not null check (length(path) between 1 and 200),
  step          smallint check (step between 1 and 30),
  origin        text check (length(origin) <= 40),
  referrer_host text check (length(referrer_host) <= 120),
  utm_source    text check (length(utm_source) <= 80),
  utm_medium    text check (length(utm_medium) <= 80),
  utm_campaign  text check (length(utm_campaign) <= 80),
  device        text check (device in ('celular', 'computador')),
  visit_id      uuid
);

create index site_events_occurred_at_idx on public.site_events (occurred_at desc);
create index site_events_event_idx on public.site_events (event, occurred_at desc);

alter table public.site_events enable row level security;
grant select on public.site_events to authenticated;

-- Leitura só para a equipe com permissão de análise; ninguém edita eventos.
create policy site_events_select on public.site_events for select to authenticated
  using ((select private.has_permission('analyses', 'read')));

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
       'diagnostico_enviado', 'newsletter') then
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

revoke execute on function public.site_event_log(text, text, integer, text, text, text, text, text, text, uuid) from public;
grant execute on function public.site_event_log(text, text, integer, text, text, text, text, text, text, uuid) to anon, authenticated;
