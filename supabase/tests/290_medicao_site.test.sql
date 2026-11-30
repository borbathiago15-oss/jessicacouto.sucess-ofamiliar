-- Medição do site: o público registra eventos pela função validada, não lê a
-- tabela, e evento ou caminho fora do esperado é recusado. Dados fictícios.
begin;
select no_plan();

select tests.as_anon();
select lives_ok($$ select public.site_event_log('pagina', '/') $$, 'página vista é registrada');
select lives_ok(
  $$ select public.site_event_log('diagnostico_passo', '/diagnostico', 3, 'pagina', 'Exemplo.TEST',
                                  'origem-ficticia', null, null, 'celular', gen_random_uuid()) $$,
  'passo do diagnóstico com origem e visita');
select lives_ok($$ select public.site_event_log('video_inicio', '/pagina-ficticia') $$, 'play de vídeo é registrado');
select throws_ok($$ select public.site_event_log('evento_inventado', '/') $$, '22023', 'Evento desconhecido.',
                 'evento fora da lista é recusado');
select throws_ok($$ select public.site_event_log('pagina', 'javascript:alert(1)') $$, '22023', 'Caminho inválido.',
                 'caminho que não começa com / é recusado');
select throws_ok($$ select count(*) from public.site_events $$, '42501', null, 'anon não lê os eventos');

select tests.as_postgres();
select is((select count(*)::int from public.site_events), 3, 'três eventos gravados');
select is((select referrer_host from public.site_events where event = 'diagnostico_passo'), 'exemplo.test',
          'origem da visita é gravada em minúsculas');
select is((select step::int from public.site_events where event = 'diagnostico_passo'), 3, 'passo gravado');
select ok((select device is null and visit_id is null from public.site_events where event = 'pagina'),
          'sem autorização de medição, nenhum identificador de visita');

select * from finish();
rollback;
