-- Motor de cotações: schema, regras de integridade e segurança (RLS).
-- Dinheiro sempre em centavos (inteiro). Datas de vigência em `date`.

create extension if not exists pgcrypto;

-- ===========================================================================
-- Configuração (editável pelo administrador)
-- ===========================================================================

create table public.regionais (
  id text primary key check (id ~ '^[a-z0-9_-]+$'),
  nome text not null check (length(trim(nome)) > 0)
);

-- A UF é a chave: cada estado pertence a uma regional só (R1).
create table public.regional_ufs (
  uf text primary key check (uf ~ '^[A-Z]{2}$'),
  regional_id text not null references public.regionais (id) on delete cascade
);

create table public.bases (
  id text primary key check (id ~ '^[a-z0-9_-]+$'),
  nome text not null check (length(trim(nome)) > 0),
  publico text not null default 'interno' check (publico in ('interno', 'externo'))
);

create table public.base_regionais (
  base_id text not null references public.bases (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  primary key (base_id, regional_id)
);

create table public.categorias (
  id text primary key,
  nome text not null,
  tipo_veiculo text not null check (tipo_veiculo in ('carro', 'moto', 'caminhao')),
  desempate int not null
);

create table public.servicos (
  id text primary key check (id ~ '^[a-z0-9_]+$'),
  nome text not null check (length(trim(nome)) > 0),
  tipo text not null default 'cobertura'
);

create table public.adicionais (
  id text primary key check (id ~ '^[a-z0-9_]+$'),
  nome text not null check (length(trim(nome)) > 0),
  preco_centavos int not null check (preco_centavos >= 0)
);

create table public.adicional_conflitos (
  adicional_id text not null references public.adicionais (id) on delete cascade,
  conflita_com text not null references public.adicionais (id) on delete cascade,
  primary key (adicional_id, conflita_com),
  check (adicional_id <> conflita_com)
);

create table public.planos (
  id text primary key check (id ~ '^[a-z0-9_]+$'),
  nome text not null check (length(trim(nome)) > 0),
  descricao text not null default '',
  tipo_veiculo text not null check (tipo_veiculo in ('carro', 'moto', 'caminhao')),
  ordem int not null default 0
);

create table public.plano_regionais (
  plano_id text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  primary key (plano_id, regional_id)
);

-- Composição do plano em cada regional: serviços (R18) e adicionais oferecidos com preço (R19).
create table public.plano_servicos (
  plano_id text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  servico_id text not null references public.servicos (id) on delete cascade,
  detalhe text,
  ordem int not null default 0,
  primary key (plano_id, regional_id, servico_id)
);

create table public.plano_adicionais (
  plano_id text not null references public.planos (id) on delete cascade,
  regional_id text not null references public.regionais (id) on delete cascade,
  adicional_id text not null references public.adicionais (id) on delete cascade,
  preco_centavos int not null check (preco_centavos >= 0),
  ordem int not null default 0,
  primary key (plano_id, regional_id, adicional_id)
);

-- Listas de veículos: uma linha por marca em cada categoria, com versões e famílias.
create table public.listas_veiculos (
  id text primary key,
  descricao text
);

create table public.lista_marcas (
  id bigint generated always as identity primary key,
  lista_id text not null references public.listas_veiculos (id) on delete cascade,
  categoria_id text not null references public.categorias (id),
  marca text not null,
  marca_norm text not null,
  ano_minimo int,
  familias text[] not null default '{}',
  versoes text[] not null default '{}'
);
create index lista_marcas_busca on public.lista_marcas (lista_id, marca_norm);

create table public.tabelas (
  id text primary key check (id ~ '^[a-z0-9_-]+$'),
  regional_id text not null references public.regionais (id),
  nome text not null,
  vigente_de date not null,
  vigente_ate date,
  adesao_padrao_centavos int not null check (adesao_padrao_centavos >= 0),
  lista_id text not null references public.listas_veiculos (id),
  check (vigente_ate is null or vigente_ate >= vigente_de)
);

create table public.faixas (
  id bigint generated always as identity primary key,
  tabela_id text not null references public.tabelas (id) on delete cascade,
  categoria_id text not null references public.categorias (id),
  fipe_de_centavos bigint not null check (fipe_de_centavos >= 0),
  fipe_ate_centavos bigint not null,
  adesao_centavos int check (adesao_centavos is null or adesao_centavos >= 0),
  participacao_tipo text not null check (participacao_tipo in ('fixa', 'percentual')),
  participacao_centavos int check (participacao_centavos is null or participacao_centavos >= 0),
  participacao_bps int check (participacao_bps is null or participacao_bps between 0 and 10000),
  cobra_rastreador boolean not null default false,
  check (fipe_ate_centavos >= fipe_de_centavos),
  check (
    (participacao_tipo = 'fixa' and participacao_centavos is not null)
    or (participacao_tipo = 'percentual' and participacao_bps is not null)
  )
);
create index faixas_tabela on public.faixas (tabela_id, categoria_id, fipe_de_centavos);

create table public.faixa_mensalidades (
  faixa_id bigint not null references public.faixas (id) on delete cascade,
  plano_id text not null references public.planos (id) on delete cascade,
  mensalidade_centavos int not null check (mensalidade_centavos >= 0),
  primary key (faixa_id, plano_id)
);

-- ===========================================================================
-- Usuários
-- ===========================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  email text not null,
  whatsapp text,
  papel text not null default 'vendedor' check (papel in ('admin', 'vendedor')),
  base_id text references public.bases (id),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Todo usuário novo nasce vendedor, sem base. O papel só muda pelo servidor (service role).
create function public.criar_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger ao_criar_usuario
after insert on auth.users
for each row execute function public.criar_profile();

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and papel = 'admin' and ativo
  );
$$;

create function public.is_ativo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and ativo);
$$;

-- ===========================================================================
-- Operação: negociações e cotações
-- ===========================================================================

create table public.negociacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  etapa text not null default 'novo_lead'
    check (etapa in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')),
  motivo_perda text,
  cliente_nome text not null check (length(trim(cliente_nome)) > 0),
  cliente_celular text not null,
  cliente_email text,
  veiculo_placa text,
  veiculo_tipo text not null check (veiculo_tipo in ('carro', 'moto', 'caminhao')),
  veiculo_marca text not null,
  veiculo_modelo text not null,
  veiculo_ano int,
  valor_fipe_centavos bigint not null check (valor_fipe_centavos >= 0),
  fipe_codigo text,
  uf text check (uf is null or uf ~ '^[A-Z]{2}$'),
  base_id text not null references public.bases (id),
  vendedor_id uuid not null references public.profiles (id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index negociacoes_vendedor on public.negociacoes (vendedor_id, etapa);

create table public.negociacao_eventos (
  id bigint generated always as identity primary key,
  negociacao_id uuid not null references public.negociacoes (id) on delete cascade,
  tipo text not null check (tipo in ('criada', 'etapa', 'cotacao', 'proposta_enviada', 'proposta_vista', 'edicao')),
  de_etapa text,
  para_etapa text,
  descricao text,
  usuario_id uuid references public.profiles (id),
  criado_em timestamptz not null default now()
);
create index negociacao_eventos_neg on public.negociacao_eventos (negociacao_id, criado_em);

create sequence public.cotacao_numero_seq start 1;

-- A cotação é um retrato (R26): grava a entrada e o resultado completo e nunca muda.
create table public.cotacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint not null unique default nextval('public.cotacao_numero_seq'),
  token text not null unique default encode(gen_random_bytes(18), 'hex'),
  negociacao_id uuid not null references public.negociacoes (id) on delete cascade,
  criado_por uuid not null references public.profiles (id),
  criado_em timestamptz not null default now(),
  data_cotacao date not null,
  status text not null check (status in ('ok', 'fora_da_tabela')),
  motivo text,
  regional_id text,
  tabela_id text,
  categoria_id text,
  plano_escolhido text,
  valor_fipe_centavos bigint not null,
  mensalidade_escolhida_centavos int,
  valida_ate date not null,
  entrada jsonb not null,
  snapshot jsonb not null,
  enviada_em timestamptz,
  vista_em timestamptz,
  visualizacoes int not null default 0
);
create index cotacoes_negociacao on public.cotacoes (negociacao_id, criado_em desc);
create index cotacoes_criado_por on public.cotacoes (criado_por, criado_em desc);

-- Defesa extra: o retrato não pode ser alterado, só os campos de acompanhamento.
create function public.cotacao_imutavel()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.numero is distinct from old.numero
    or new.token is distinct from old.token
    or new.negociacao_id is distinct from old.negociacao_id
    or new.criado_por is distinct from old.criado_por
    or new.criado_em is distinct from old.criado_em
    or new.data_cotacao is distinct from old.data_cotacao
    or new.status is distinct from old.status
    or new.entrada is distinct from old.entrada
    or new.snapshot is distinct from old.snapshot
    or new.valida_ate is distinct from old.valida_ate then
    raise exception 'A cotação gerada não pode ser alterada. Gere uma nova cotação.';
  end if;
  return new;
end;
$$;

create trigger cotacao_imutavel
before update on public.cotacoes
for each row execute function public.cotacao_imutavel();

create function public.tocar_atualizado_em()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

create trigger negociacoes_atualizado_em
before update on public.negociacoes
for each row execute function public.tocar_atualizado_em();

-- Proposta pública: só quem tem o token lê, e só aquela cotação.
-- Conta a visualização quando quem abre não está logado (o cliente).
create function public.proposta_publica(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.cotacoes%rowtype;
begin
  if p_token is null or length(p_token) < 20 then
    return null;
  end if;

  select * into c from public.cotacoes where token = p_token and status = 'ok';
  if not found then
    return null;
  end if;

  if auth.uid() is null then
    update public.cotacoes
      set visualizacoes = visualizacoes + 1,
          vista_em = coalesce(vista_em, now())
      where id = c.id;
    if c.vista_em is null then
      insert into public.negociacao_eventos (negociacao_id, tipo, descricao)
      values (c.negociacao_id, 'proposta_vista', 'O cliente abriu a proposta nº ' || c.numero);
    end if;
  end if;

  return jsonb_build_object(
    'numero', c.numero,
    'criado_em', c.criado_em,
    'valida_ate', c.valida_ate,
    'snapshot', c.snapshot
  );
end;
$$;

revoke all on function public.proposta_publica(text) from public;
grant execute on function public.proposta_publica(text) to anon, authenticated;

-- ===========================================================================
-- RLS
-- ===========================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'regionais', 'regional_ufs', 'bases', 'base_regionais', 'categorias', 'servicos',
    'adicionais', 'adicional_conflitos', 'planos', 'plano_regionais', 'plano_servicos',
    'plano_adicionais', 'listas_veiculos', 'lista_marcas', 'tabelas', 'faixas', 'faixa_mensalidades'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "logado lê" on public.%I for select to authenticated using (public.is_ativo())', t);
    execute format(
      'create policy "admin insere" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format(
      'create policy "admin altera" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format(
      'create policy "admin apaga" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end;
$$;

alter table public.profiles enable row level security;
create policy "logado lê perfis" on public.profiles
  for select to authenticated using (public.is_ativo() or id = auth.uid());
create policy "admin altera perfis" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

alter table public.negociacoes enable row level security;
create policy "vê as suas" on public.negociacoes
  for select to authenticated using (public.is_ativo() and (vendedor_id = auth.uid() or public.is_admin()));
create policy "cria as suas" on public.negociacoes
  for insert to authenticated with check (public.is_ativo() and vendedor_id = auth.uid());
create policy "altera as suas" on public.negociacoes
  for update to authenticated
  using (public.is_ativo() and (vendedor_id = auth.uid() or public.is_admin()))
  with check (public.is_ativo() and (vendedor_id = auth.uid() or public.is_admin()));
create policy "admin apaga" on public.negociacoes
  for delete to authenticated using (public.is_admin());

alter table public.negociacao_eventos enable row level security;
create policy "vê eventos das suas" on public.negociacao_eventos
  for select to authenticated using (
    exists (select 1 from public.negociacoes n where n.id = negociacao_id)
  );
create policy "registra eventos nas suas" on public.negociacao_eventos
  for insert to authenticated with check (
    usuario_id = auth.uid()
    and exists (select 1 from public.negociacoes n where n.id = negociacao_id)
  );

-- Cotações: leitura pelo dono da negociação ou admin. Não há política de insert/update:
-- só o servidor grava (service role), depois de calcular com o motor.
alter table public.cotacoes enable row level security;
create policy "vê cotações das suas" on public.cotacoes
  for select to authenticated using (
    exists (select 1 from public.negociacoes n where n.id = negociacao_id)
  );
