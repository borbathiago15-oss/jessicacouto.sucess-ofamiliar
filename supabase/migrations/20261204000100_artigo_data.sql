-- Artigos: data de publicação editorial. Quem escreve pode informar a data do
-- artigo (ex.: texto publicado antes em outro lugar); sem ela, continua valendo a
-- data da primeira publicação no site. A lista segue ordenada pela data mostrada.

create or replace function public.cms_list_published_articles()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(a order by a ->> 'published_at' desc), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'slug', substr(p.slug, length('artigos/') + 1),
      'title', p.title,
      'published_at', coalesce(
        -- Meio-dia de Brasília: a data não muda de dia em nenhum fuso.
        case when v.content -> 'artigo' ->> 'publicadoEm' ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$'
             then ((v.content -> 'artigo' ->> 'publicadoEm') || ' 12:00')::timestamp
                  at time zone 'America/Sao_Paulo' end,
        (select min(v2.published_at) from public.cms_page_versions v2
          where v2.page_id = p.id and v2.published_at is not null)),
      'updated_at', v.published_at,
      'artigo', coalesce(v.content -> 'artigo', '{}'::jsonb)
    ) as a
    from public.cms_pages p
    join public.cms_page_versions v on v.page_id = p.id and v.status = 'published'
    where p.slug like 'artigos/%'
  ) t;
$$;
