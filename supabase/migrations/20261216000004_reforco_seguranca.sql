-- Reforço de segurança, achado na auditoria do RLS. O app já respeitava tudo isto; agora o banco
-- garante o mesmo para quem chamar a API do Supabase direto, sem passar pelo app.

-- 1) O papel anônimo não lê nem grava tabela nenhuma (a proposta pública passa por função
--    security definer). Tira as permissões que o Supabase concede por padrão, inclusive TRUNCATE,
--    que o RLS não cobre. Logados também não precisam de TRUNCATE, TRIGGER nem REFERENCES.
revoke all on all tables in schema public from anon;
revoke truncate, trigger, references on all tables in schema public from authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke truncate, trigger, references on tables from authenticated;

-- 2) Perfis: cada um vê o próprio; o admin vê todos; o vendedor vê só o nome de quem aparece nas
--    negociações dele (autor de cotação ou de evento). Antes, qualquer logado lia e-mail e WhatsApp
--    de todos os usuários.
drop policy if exists "logado lê perfis" on public.profiles;
create policy "lê o próprio perfil e os de quem participa das suas negociações" on public.profiles
  for select to authenticated using (
    id = auth.uid()
    or public.is_admin()
    or (
      public.is_ativo()
      and (
        exists (select 1 from public.negociacao_eventos e where e.usuario_id = profiles.id)
        or exists (select 1 from public.cotacoes c where c.criado_por = profiles.id)
      )
    )
  );

-- 3) Eventos: o "cliente abriu a proposta" só é gravado pela função da proposta pública. Pela API,
--    o vendedor registra apenas os eventos do próprio trabalho.
drop policy if exists "registra eventos nas suas" on public.negociacao_eventos;
create policy "registra eventos nas suas" on public.negociacao_eventos
  for insert to authenticated with check (
    usuario_id = auth.uid()
    and tipo <> 'proposta_vista'
    and exists (select 1 from public.negociacoes n where n.id = negociacao_id)
  );

-- 4) Regras do funil no próprio banco: venda só com uma cotação com planos; perdida só com motivo.
create function public.validar_etapa()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.etapa is distinct from old.etapa then
    if new.etapa = 'venda' and not exists (
      select 1 from public.cotacoes c where c.negociacao_id = new.id and c.status = 'ok'
    ) then
      raise exception 'Para marcar como venda, gere antes uma cotação com planos.' using errcode = 'check_violation';
    end if;
    if new.etapa = 'perdida' and coalesce(btrim(new.motivo_perda), '') = '' then
      raise exception 'Diga por que a negociação foi perdida.' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

create trigger negociacoes_validar_etapa
before update of etapa on public.negociacoes
for each row execute function public.validar_etapa();

-- 5) Funções auxiliares do RLS não precisam ser chamadas por quem não está logado.
revoke execute on function public.is_admin() from anon, public;
revoke execute on function public.is_ativo() from anon, public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_ativo() to authenticated;
