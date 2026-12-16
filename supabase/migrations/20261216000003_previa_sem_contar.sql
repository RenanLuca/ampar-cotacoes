-- Prévia de link (WhatsApp, Telegram, redes): o robô que monta o cartão abre a proposta antes do
-- cliente. Essa leitura não pode contar como "o cliente abriu". A função ganha `p_contar`; o app
-- passa false quando quem pede é um robô de prévia ou a imagem do cartão.

drop function if exists public.proposta_publica(text);

create function public.proposta_publica(p_token text, p_contar boolean default true)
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

  if p_contar and auth.uid() is null then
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

revoke all on function public.proposta_publica(text, boolean) from public;
grant execute on function public.proposta_publica(text, boolean) to anon, authenticated;
