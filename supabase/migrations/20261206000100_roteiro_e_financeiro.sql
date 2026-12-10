-- 1. Roteiro por contrato: cada contrato pode dizer quais etapas do atendimento
--    fazem parte do serviço vendido. Sem lista (null), valem todas.
alter table public.contracts
  add column roteiro text[]
    check (roteiro is null
           or roteiro <@ array['familia', 'questionarios', 'raiox', 'organograma', 'pdca', 'relatorio', 'portal']);

-- 2. Financeiro com permissão própria: ver e alterar o caixa deixa de vir junto
--    com propostas e contratos. Começa só com a administradora.
insert into public.permissions (module, action, description) values
  ('cash', 'read', 'Ver o caixa: parcelas, recebimentos e valores em atraso'),
  ('cash', 'manage', 'Definir o plano de pagamento e registrar recebimentos');
insert into public.role_permissions (role_key, module, action) values
  ('admin', 'cash', 'read'),
  ('admin', 'cash', 'manage');

drop policy contract_payments_select on public.contract_payments;
drop policy contract_payments_insert on public.contract_payments;
drop policy contract_payments_update on public.contract_payments;
drop policy contract_payments_delete on public.contract_payments;

create policy contract_payments_select on public.contract_payments for select to authenticated
  using ((select private.has_permission('cash', 'read')) and private.can_access_organization(organization_id));
create policy contract_payments_insert on public.contract_payments for insert to authenticated
  with check ((select private.has_permission('cash', 'manage'))
              and exists (select 1 from public.contracts c
                           where c.id = contract_id and private.can_access_organization(c.organization_id)));
create policy contract_payments_update on public.contract_payments for update to authenticated
  using ((select private.has_permission('cash', 'manage')) and private.can_access_organization(organization_id))
  with check (private.can_access_organization(organization_id));
create policy contract_payments_delete on public.contract_payments for delete to authenticated
  using ((select private.has_permission('cash', 'manage')) and private.can_access_organization(organization_id)
         and paid_on is null);

-- Parcela recebida não muda de valor previsto, vencimento, descrição nem forma:
-- para corrigir, desfaça o recebimento antes.
create or replace function private.guard_contract_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  if tg_op = 'UPDATE' and new.contract_id <> old.contract_id then
    raise exception 'A parcela não muda de contrato.' using errcode = '55000';
  end if;
  if tg_op = 'UPDATE' and old.paid_on is not null and new.paid_on is not null
     and (new.amount <> old.amount or new.due_on <> old.due_on
          or new.label <> old.label or new.method <> old.method) then
    raise exception 'Parcela recebida não é alterada: desfaça o recebimento antes.' using errcode = '55000';
  end if;
  select c.organization_id into v_org from public.contracts c where c.id = new.contract_id;
  if v_org is null then
    raise exception 'Contrato não encontrado.' using errcode = '23503';
  end if;
  new.organization_id := v_org;
  new.updated_at := now();
  return new;
end;
$$;
