"use server";

import { revalidatePath } from "next/cache";

import { falha, mensagemDoBanco, type Resultado } from "@/lib/acao";
import { usuarioDaAction } from "@/lib/auth";
import { criarFonteSupabase } from "@/lib/cotacao/fonte-supabase";
import { cotar } from "@/lib/cotacao/motor";
import type { EntradaCotacao } from "@/lib/cotacao/tipos";
import { hojeSP } from "@/lib/datas";
import { ETAPA_POR_ID, formatarNumero, type Etapa } from "@/lib/dominio";
import { schemaAjustes, schemaNegociacao, type Ajustes, type DadosNegociacao } from "@/lib/schemas";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

function revalidarNegociacao(id?: string) {
  revalidatePath("/");
  revalidatePath("/negociacoes");
  revalidatePath("/cotacoes");
  if (id) revalidatePath(`/negociacoes/${id}`);
}

// ---------------------------------------------------------------------------
// Criar e editar

export async function criarNegociacao(dados: DadosNegociacao): Promise<Resultado<{ id: string }>> {
  const { erro, usuario } = await usuarioDaAction();
  if (!usuario) return falha(erro);

  const parsed = schemaNegociacao.safeParse(dados);
  if (!parsed.success) return falha(parsed.error.issues[0].message);
  const d = parsed.data;

  const baseId = usuario.papel === "admin" && d.base_id ? d.base_id : usuario.base_id;
  if (!baseId) return falha("Seu usuário ainda não tem uma base. Peça ao administrador para definir.");

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("negociacoes")
    .insert({
      cliente_nome: d.cliente_nome,
      cliente_celular: d.cliente_celular,
      cliente_email: d.cliente_email || null,
      veiculo_placa: d.veiculo_placa || null,
      veiculo_tipo: d.veiculo_tipo,
      veiculo_marca: d.veiculo_marca,
      veiculo_modelo: d.veiculo_modelo,
      veiculo_ano: d.veiculo_ano,
      valor_fipe_centavos: d.valor_fipe_centavos,
      fipe_codigo: d.fipe_codigo || null,
      uf: d.uf,
      base_id: baseId,
      vendedor_id: usuario.id,
    })
    .select("id")
    .single();
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar a negociação"));

  await supabase.from("negociacao_eventos").insert({
    negociacao_id: data.id,
    tipo: "criada",
    para_etapa: "novo_lead",
    descricao: "Negociação criada",
    usuario_id: usuario.id,
  });

  revalidarNegociacao();
  return { ok: true, id: data.id };
}

export async function editarNegociacao(args: {
  id: string;
  dados: DadosNegociacao;
}): Promise<Resultado> {
  const { erro, usuario } = await usuarioDaAction();
  if (!usuario) return falha(erro);

  const parsed = schemaNegociacao.safeParse(args.dados);
  if (!parsed.success) return falha(parsed.error.issues[0].message);
  const d = parsed.data;

  const supabase = await criarClienteServidor();
  const alteracao: Record<string, unknown> = {
    cliente_nome: d.cliente_nome,
    cliente_celular: d.cliente_celular,
    cliente_email: d.cliente_email || null,
    veiculo_placa: d.veiculo_placa || null,
    veiculo_tipo: d.veiculo_tipo,
    veiculo_marca: d.veiculo_marca,
    veiculo_modelo: d.veiculo_modelo,
    veiculo_ano: d.veiculo_ano,
    valor_fipe_centavos: d.valor_fipe_centavos,
    fipe_codigo: d.fipe_codigo || null,
    uf: d.uf,
  };
  if (usuario.papel === "admin" && d.base_id) alteracao.base_id = d.base_id;

  const { data, error } = await supabase.from("negociacoes").update(alteracao).eq("id", args.id).select("id");
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar"));
  if (!data?.length) return falha("Negociação não encontrada.");

  await supabase.from("negociacao_eventos").insert({
    negociacao_id: args.id,
    tipo: "edicao",
    descricao: "Dados do cliente ou do veículo atualizados. Cotações anteriores continuam como foram geradas.",
    usuario_id: usuario.id,
  });

  revalidarNegociacao(args.id);
  return { ok: true };
}

export async function excluirNegociacao(id: string): Promise<Resultado> {
  const { erro, usuario } = await usuarioDaAction({ admin: true });
  if (!usuario) return falha(erro);
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("negociacoes").delete().eq("id", id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir"));
  revalidarNegociacao();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Funil

export async function moverEtapa(args: {
  id: string;
  etapa: Etapa;
  motivo?: string;
}): Promise<Resultado<{ etapa: Etapa }>> {
  const { erro, usuario } = await usuarioDaAction();
  if (!usuario) return falha(erro);
  if (!ETAPA_POR_ID[args.etapa]) return falha("Etapa inválida.");

  const supabase = await criarClienteServidor();
  const { data: neg } = await supabase.from("negociacoes").select("id, etapa").eq("id", args.id).maybeSingle();
  if (!neg) return falha("Negociação não encontrada.");
  if (neg.etapa === args.etapa) return { ok: true, etapa: args.etapa };

  const motivo = args.motivo?.trim();
  if (args.etapa === "perdida" && !motivo) return falha("Diga por que a negociação foi perdida.");

  if (args.etapa === "venda") {
    const { count } = await supabase
      .from("cotacoes")
      .select("id", { count: "exact", head: true })
      .eq("negociacao_id", args.id)
      .eq("status", "ok");
    if (!count) return falha("Para marcar como venda, gere antes uma cotação com planos.");
  }

  const { error } = await supabase
    .from("negociacoes")
    .update({ etapa: args.etapa, motivo_perda: args.etapa === "perdida" ? motivo : null })
    .eq("id", args.id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível mover a negociação"));

  await supabase.from("negociacao_eventos").insert({
    negociacao_id: args.id,
    tipo: "etapa",
    de_etapa: neg.etapa,
    para_etapa: args.etapa,
    descricao: args.etapa === "perdida" ? `Motivo: ${motivo}` : null,
    usuario_id: usuario.id,
  });

  revalidarNegociacao(args.id);
  return { ok: true, etapa: args.etapa };
}

// ---------------------------------------------------------------------------
// Cotação

/** Monta a entrada do motor a partir da negociação gravada + ajustes do vendedor. */
function entradaDaNegociacao(
  neg: {
    base_id: string;
    uf: string | null;
    veiculo_tipo: string;
    veiculo_marca: string;
    veiculo_modelo: string;
    veiculo_ano: number | null;
    valor_fipe_centavos: number;
  },
  ajustes: Ajustes,
  data: string,
): EntradaCotacao {
  return {
    data,
    base: neg.base_id,
    uf: neg.uf,
    tipo: neg.veiculo_tipo as EntradaCotacao["tipo"],
    marca: neg.veiculo_marca,
    modelo: neg.veiculo_modelo,
    ano_modelo: neg.veiculo_ano,
    valor_fipe_centavos: Number(neg.valor_fipe_centavos),
    plano: ajustes.plano ?? null,
    adicionais: ajustes.adicionais ?? {},
    adesoes: ajustes.adesoes ?? {},
    cupom_pct: ajustes.cupom_pct ?? null,
  };
}

/**
 * Gera a cotação: recalcula no servidor (não confia em valores vindos do navegador),
 * grava o retrato com a service role e move a negociação para "Cotação".
 */
export async function gerarCotacao(args: {
  negociacaoId: string;
  ajustes: Ajustes;
}): Promise<Resultado<{ id: string; numero: number; status: "ok" | "fora_da_tabela" }>> {
  const { erro, usuario } = await usuarioDaAction();
  if (!usuario) return falha(erro);

  const ajustes = schemaAjustes.safeParse(args.ajustes);
  if (!ajustes.success) return falha("Ajustes inválidos.");

  const supabase = await criarClienteServidor();
  const { data: neg } = await supabase
    .from("negociacoes")
    .select("*, bases(nome)")
    .eq("id", args.negociacaoId)
    .maybeSingle();
  if (!neg) return falha("Negociação não encontrada.");

  // Só o administrador pode cotar numa data diferente de hoje (tabela de outra vigência).
  const data = usuario.papel === "admin" && ajustes.data.data ? ajustes.data.data : hojeSP();
  const entrada = entradaDaNegociacao(neg, ajustes.data, data);
  const resultado = await cotar(entrada, criarFonteSupabase());
  if (resultado.status === "erro") return falha(resultado.mensagem);

  const { data: vendedor } = await supabase
    .from("profiles")
    .select("nome, whatsapp, email")
    .eq("id", neg.vendedor_id)
    .maybeSingle();

  const escolhido = resultado.status === "ok" ? resultado.planos.find((p) => p.selecionado) : undefined;

  const snapshot = {
    versao: 1,
    resultado,
    data_cotacao: data,
    cliente: { nome: neg.cliente_nome, celular: neg.cliente_celular, email: neg.cliente_email },
    veiculo: {
      tipo: neg.veiculo_tipo,
      placa: neg.veiculo_placa,
      marca: neg.veiculo_marca,
      modelo: neg.veiculo_modelo,
      ano: neg.veiculo_ano,
      valor_fipe_centavos: Number(neg.valor_fipe_centavos),
      fipe_codigo: neg.fipe_codigo,
      uf: neg.uf,
    },
    base: { id: neg.base_id, nome: (neg.bases as unknown as { nome: string } | null)?.nome ?? neg.base_id },
    vendedor: vendedor ?? { nome: usuario.nome, whatsapp: usuario.whatsapp, email: usuario.email },
    cotado_por: { id: usuario.id, nome: usuario.nome },
  };

  const admin = criarClienteAdmin();
  const { data: cotacao, error } = await admin
    .from("cotacoes")
    .insert({
      negociacao_id: neg.id,
      criado_por: usuario.id,
      data_cotacao: data,
      status: resultado.status,
      motivo: resultado.status === "fora_da_tabela" ? resultado.motivo : null,
      regional_id: resultado.regional,
      tabela_id: resultado.tabela,
      categoria_id: resultado.categoria,
      plano_escolhido: escolhido?.plano ?? null,
      valor_fipe_centavos: entrada.valor_fipe_centavos,
      mensalidade_escolhida_centavos: escolhido?.mensalidade_final_centavos ?? null,
      valida_ate: resultado.valida_ate,
      entrada,
      snapshot,
    })
    .select("id, numero")
    .single();
  if (error) return falha(mensagemDoBanco(error, "Não foi possível gravar a cotação"));

  const etapaNova = neg.etapa === "novo_lead" ? "cotacao" : neg.etapa;
  if (etapaNova !== neg.etapa) {
    await supabase.from("negociacoes").update({ etapa: etapaNova }).eq("id", neg.id);
  } else {
    await supabase.from("negociacoes").update({ atualizado_em: new Date().toISOString() }).eq("id", neg.id);
  }
  await supabase.from("negociacao_eventos").insert({
    negociacao_id: neg.id,
    tipo: "cotacao",
    de_etapa: etapaNova !== neg.etapa ? neg.etapa : null,
    para_etapa: etapaNova !== neg.etapa ? etapaNova : null,
    descricao:
      resultado.status === "ok"
        ? `Cotação nº ${formatarNumero(cotacao.numero)} gerada${escolhido ? ` com o plano ${escolhido.nome}` : ""}`
        : `Cotação nº ${formatarNumero(cotacao.numero)} registrada fora da tabela: ${resultado.mensagem}`,
    usuario_id: usuario.id,
  });

  revalidarNegociacao(neg.id);
  return { ok: true, id: cotacao.id, numero: Number(cotacao.numero), status: resultado.status };
}

/** O vendedor enviou a proposta (WhatsApp ou link copiado): registra e avança o funil. */
export async function registrarEnvioProposta(cotacaoId: string): Promise<Resultado> {
  const { erro, usuario } = await usuarioDaAction();
  if (!usuario) return falha(erro);

  const supabase = await criarClienteServidor();
  const { data: cot } = await supabase
    .from("cotacoes")
    .select("id, numero, negociacao_id, enviada_em, negociacoes(etapa)")
    .eq("id", cotacaoId)
    .maybeSingle();
  if (!cot) return falha("Cotação não encontrada.");

  const admin = criarClienteAdmin();
  if (!cot.enviada_em) {
    await admin.from("cotacoes").update({ enviada_em: new Date().toISOString() }).eq("id", cot.id);
  }

  const etapa = (cot.negociacoes as unknown as { etapa: Etapa } | null)?.etapa;
  const avancar = etapa === "novo_lead" || etapa === "cotacao";
  if (avancar) {
    await supabase.from("negociacoes").update({ etapa: "em_negociacao" }).eq("id", cot.negociacao_id);
  }
  await supabase.from("negociacao_eventos").insert({
    negociacao_id: cot.negociacao_id,
    tipo: "proposta_enviada",
    de_etapa: avancar ? etapa : null,
    para_etapa: avancar ? "em_negociacao" : null,
    descricao: `Proposta nº ${cot.numero} enviada ao cliente`,
    usuario_id: usuario.id,
  });

  revalidarNegociacao(cot.negociacao_id);
  return { ok: true };
}
