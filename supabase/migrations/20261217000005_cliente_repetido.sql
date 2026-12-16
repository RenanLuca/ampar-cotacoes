-- Cliente repetido: ao cadastrar uma negociação, o vendedor fica sabendo se já existe outra com o
-- mesmo celular ou a mesma placa, mesmo que seja de outro vendedor (que ele não enxerga pela RLS).
-- Evita dois vendedores atrás do mesmo cliente. Devolve só o necessário para o aviso: número,
-- nome do cliente, etapa, vendedor e se a negociação é de quem pergunta. Só para usuário ativo.

create function public.negociacoes_parecidas(
  p_celular text,
  p_placa text default null,
  p_ignorar uuid default null
)
returns table (
  id uuid,
  numero bigint,
  cliente_nome text,
  etapa text,
  vendedor_nome text,
  minha boolean,
  por text,
  atualizado_em timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with busca as (
    select
      nullif(regexp_replace(coalesce(p_celular, ''), '\D', '', 'g'), '') as celular,
      nullif(upper(regexp_replace(coalesce(p_placa, ''), '[^A-Za-z0-9]', '', 'g')), '') as placa
  )
  select
    n.id,
    n.numero,
    n.cliente_nome,
    n.etapa,
    p.nome,
    n.vendedor_id = auth.uid(),
    case when b.placa is not null and n.veiculo_placa = b.placa then 'placa' else 'celular' end,
    n.atualizado_em
  from public.negociacoes n
  join public.profiles p on p.id = n.vendedor_id
  cross join busca b
  where public.is_ativo()
    and (p_ignorar is null or n.id <> p_ignorar)
    and (
      (b.celular is not null and length(b.celular) >= 10 and n.cliente_celular = b.celular)
      or (b.placa is not null and length(b.placa) = 7 and n.veiculo_placa = b.placa)
    )
  -- As em andamento primeiro; depois as mais recentes.
  order by (n.etapa in ('venda', 'perdida')), n.atualizado_em desc
  limit 3;
$$;

revoke execute on function public.negociacoes_parecidas(text, text, uuid) from anon, public;
grant execute on function public.negociacoes_parecidas(text, text, uuid) to authenticated;

create index if not exists negociacoes_celular on public.negociacoes (cliente_celular);
create index if not exists negociacoes_placa on public.negociacoes (veiculo_placa) where veiculo_placa is not null;
