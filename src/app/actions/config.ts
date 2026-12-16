"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import { falha, mensagemDoBanco, type Resultado } from "@/lib/acao";
import { usuarioDaAction } from "@/lib/auth";
import { TAG_CATALOGO } from "@/lib/cotacao/fonte-supabase";
import { slug } from "@/lib/slug";
import { TIPOS_SERVICO, type TipoServico } from "@/lib/dominio";
import { criarClienteServidor } from "@/lib/supabase/server";

// Toda alteração de configuração: confere admin, grava com o cliente do usuário (o RLS confere
// de novo) e invalida o catálogo em cache usado pelo motor.

async function comoAdmin() {
  const { erro, usuario } = await usuarioDaAction({ admin: true });
  if (!usuario) return { erro, supabase: null };
  return { erro: null, supabase: await criarClienteServidor() };
}

function invalidar(...caminhos: string[]) {
  revalidateTag(TAG_CATALOGO, { expire: 0 });
  for (const c of caminhos) revalidatePath(c);
}

const nome = z.string().trim().min(2, "Nome muito curto").max(120);
const centavos = z.number().int().min(0, "Valor não pode ser negativo");

// ---------------------------------------------------------------------------
// Regionais

export async function salvarRegional(args: { id?: string; nome: string; ufs: string[] }): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = z.object({ id: z.string().optional(), nome, ufs: z.array(z.string().regex(/^[A-Z]{2}$/)) }).safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);

  const id = p.data.id ?? slug(p.data.nome);
  const { error } = await supabase.from("regionais").upsert({ id, nome: p.data.nome });
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar a regional"));

  const { error: e1 } = await supabase.from("regional_ufs").delete().eq("regional_id", id);
  if (e1) return falha(mensagemDoBanco(e1, "Não foi possível atualizar os estados"));
  if (p.data.ufs.length) {
    // Upsert pela UF: um estado marcado aqui sai da regional em que estava (R1: uma regional por estado).
    const { error: e2 } = await supabase
      .from("regional_ufs")
      .upsert(p.data.ufs.map((uf) => ({ uf, regional_id: id })), { onConflict: "uf" });
    if (e2) return falha(mensagemDoBanco(e2, "Não foi possível atualizar os estados"));
  }
  invalidar("/config/regionais");
  return { ok: true };
}

export async function excluirRegional(id: string): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const { error } = await supabase.from("regionais").delete().eq("id", id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir a regional"));
  invalidar("/config/regionais");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Bases

export async function salvarBase(args: {
  id?: string;
  nome: string;
  publico: "interno" | "externo";
  regionais: string[];
}): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = z
    .object({ id: z.string().optional(), nome, publico: z.enum(["interno", "externo"]), regionais: z.array(z.string()) })
    .safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);

  const id = p.data.id ?? slug(p.data.nome, "-");
  const { error } = await supabase.from("bases").upsert({ id, nome: p.data.nome, publico: p.data.publico });
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar a base"));
  await supabase.from("base_regionais").delete().eq("base_id", id);
  if (p.data.regionais.length) {
    const { error: e } = await supabase
      .from("base_regionais")
      .insert(p.data.regionais.map((r) => ({ base_id: id, regional_id: r })));
    if (e) return falha(mensagemDoBanco(e, "Não foi possível salvar as regionais da base"));
  }
  invalidar("/config/bases");
  return { ok: true };
}

export async function excluirBase(id: string): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const { error } = await supabase.from("bases").delete().eq("id", id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir a base"));
  invalidar("/config/bases");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Serviços

export async function salvarServico(args: { id?: string; nome: string; tipo: string }): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = z.object({ id: z.string().optional(), nome, tipo: z.enum(TIPOS_SERVICO.map((t) => t.id) as [TipoServico, ...TipoServico[]], "Escolha o tipo do serviço") }).safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);
  const id = p.data.id ?? slug(p.data.nome);
  const { error } = p.data.id
    ? await supabase.from("servicos").update({ nome: p.data.nome, tipo: p.data.tipo }).eq("id", id)
    : await supabase.from("servicos").insert({ id, nome: p.data.nome, tipo: p.data.tipo });
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar o serviço"));
  invalidar("/config/servicos");
  return { ok: true };
}

export async function excluirServico(id: string): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const { error } = await supabase.from("servicos").delete().eq("id", id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir o serviço"));
  invalidar("/config/servicos", "/config/planos");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Adicionais

export async function salvarAdicional(args: {
  id?: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
  aplicarNosPlanos: boolean;
}): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = z
    .object({
      id: z.string().optional(),
      nome,
      preco_centavos: centavos,
      conflita_com: z.array(z.string()),
      aplicarNosPlanos: z.boolean(),
    })
    .safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);

  const id = p.data.id ?? slug(p.data.nome);
  const { error } = p.data.id
    ? await supabase.from("adicionais").update({ nome: p.data.nome, preco_centavos: p.data.preco_centavos }).eq("id", id)
    : await supabase.from("adicionais").insert({ id, nome: p.data.nome, preco_centavos: p.data.preco_centavos });
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar o adicional"));

  // Conflitos valem nos dois sentidos (R21).
  await supabase.from("adicional_conflitos").delete().or(`adicional_id.eq.${id},conflita_com.eq.${id}`);
  const outros = p.data.conflita_com.filter((o) => o !== id);
  if (outros.length) {
    const pares = outros.flatMap((o) => [
      { adicional_id: id, conflita_com: o },
      { adicional_id: o, conflita_com: id },
    ]);
    const { error: e } = await supabase.from("adicional_conflitos").insert(pares);
    if (e) return falha(mensagemDoBanco(e, "Não foi possível salvar os conflitos"));
  }

  if (p.data.id && p.data.aplicarNosPlanos) {
    await supabase.from("plano_adicionais").update({ preco_centavos: p.data.preco_centavos }).eq("adicional_id", id);
  }
  invalidar("/config/adicionais", "/config/planos");
  return { ok: true };
}

export async function excluirAdicional(id: string): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const { error } = await supabase.from("adicionais").delete().eq("id", id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir o adicional"));
  invalidar("/config/adicionais", "/config/planos");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Planos

export async function salvarPlano(args: {
  id?: string;
  nome: string;
  descricao: string;
  tipo_veiculo: "carro" | "moto" | "caminhao";
  ordem: number;
  regionais: string[];
}): Promise<Resultado<{ id: string }>> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = z
    .object({
      id: z.string().optional(),
      nome,
      descricao: z.string().trim().max(200),
      tipo_veiculo: z.enum(["carro", "moto", "caminhao"]),
      ordem: z.number().int(),
      regionais: z.array(z.string()),
    })
    .safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);

  const id = p.data.id ?? slug(p.data.nome);
  const dados = { nome: p.data.nome, descricao: p.data.descricao, tipo_veiculo: p.data.tipo_veiculo, ordem: p.data.ordem };
  const { error } = p.data.id
    ? await supabase.from("planos").update(dados).eq("id", id)
    : await supabase.from("planos").insert({ id, ...dados });
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar o plano"));

  await supabase.from("plano_regionais").delete().eq("plano_id", id);
  if (p.data.regionais.length) {
    const { error: e } = await supabase
      .from("plano_regionais")
      .insert(p.data.regionais.map((r) => ({ plano_id: id, regional_id: r })));
    if (e) return falha(mensagemDoBanco(e, "Não foi possível salvar as regionais do plano"));
  }
  invalidar("/config/planos", `/config/planos/${id}`);
  return { ok: true, id };
}

export async function salvarComposicao(args: {
  plano: string;
  regional: string;
  servicos: { servico: string; detalhe: string }[];
  adicionais: { adicional: string; preco_centavos: number }[];
}): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = z
    .object({
      plano: z.string(),
      regional: z.string(),
      servicos: z.array(z.object({ servico: z.string(), detalhe: z.string().trim().max(200) })),
      adicionais: z.array(z.object({ adicional: z.string(), preco_centavos: centavos })),
    })
    .safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);
  const { plano, regional } = p.data;

  await supabase.from("plano_servicos").delete().eq("plano_id", plano).eq("regional_id", regional);
  await supabase.from("plano_adicionais").delete().eq("plano_id", plano).eq("regional_id", regional);

  if (p.data.servicos.length) {
    const { error } = await supabase.from("plano_servicos").insert(
      p.data.servicos.map((s, i) => ({
        plano_id: plano,
        regional_id: regional,
        servico_id: s.servico,
        detalhe: s.detalhe || null,
        ordem: i,
      })),
    );
    if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar os serviços"));
  }
  if (p.data.adicionais.length) {
    const { error } = await supabase.from("plano_adicionais").insert(
      p.data.adicionais.map((a, i) => ({
        plano_id: plano,
        regional_id: regional,
        adicional_id: a.adicional,
        preco_centavos: a.preco_centavos,
        ordem: i,
      })),
    );
    if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar os adicionais"));
  }
  invalidar(`/config/planos/${plano}`, "/config/planos");
  return { ok: true };
}

export async function excluirPlano(id: string): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const { error } = await supabase.from("planos").delete().eq("id", id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir o plano"));
  invalidar("/config/planos");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Tabelas de preço

const schemaTabela = z
  .object({
    id: z.string().optional(),
    regional_id: z.string().min(1, "Escolha a regional"),
    nome,
    vigente_de: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inicial inválida"),
    vigente_ate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    adesao_padrao_centavos: centavos,
    lista_id: z.string().min(1, "Escolha a lista de veículos"),
    copiar_de: z.string().nullable().optional(),
  })
  .refine((t) => !t.vigente_ate || t.vigente_ate >= t.vigente_de, "A vigência final precisa ser depois da inicial");

export async function salvarTabela(args: z.input<typeof schemaTabela>): Promise<Resultado<{ id: string }>> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = schemaTabela.safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);
  const t = p.data;

  const dados = {
    regional_id: t.regional_id,
    nome: t.nome,
    vigente_de: t.vigente_de,
    vigente_ate: t.vigente_ate,
    adesao_padrao_centavos: t.adesao_padrao_centavos,
    lista_id: t.lista_id,
  };

  if (t.id) {
    const { error } = await supabase.from("tabelas").update(dados).eq("id", t.id);
    if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar a tabela"));
    invalidar("/config/tabelas", `/config/tabelas/${t.id}`);
    return { ok: true, id: t.id };
  }

  const id = `${t.regional_id}-${t.vigente_de}`;
  const { error } = await supabase.from("tabelas").insert({ id, ...dados });
  if (error) return falha(mensagemDoBanco(error, "Não foi possível criar a tabela"));

  if (t.copiar_de) {
    const { data: faixas } = await supabase
      .from("faixas")
      .select("*, faixa_mensalidades(plano_id, mensalidade_centavos)")
      .eq("tabela_id", t.copiar_de);
    for (const f of faixas ?? []) {
      const { data: nova, error: e } = await supabase
        .from("faixas")
        .insert({
          tabela_id: id,
          categoria_id: f.categoria_id,
          fipe_de_centavos: f.fipe_de_centavos,
          fipe_ate_centavos: f.fipe_ate_centavos,
          adesao_centavos: f.adesao_centavos,
          participacao_tipo: f.participacao_tipo,
          participacao_centavos: f.participacao_centavos,
          participacao_bps: f.participacao_bps,
          cobra_rastreador: f.cobra_rastreador,
        })
        .select("id")
        .single();
      if (e) return falha(mensagemDoBanco(e, "Tabela criada, mas houve erro ao copiar as faixas"));
      const mensalidades = (f.faixa_mensalidades as { plano_id: string; mensalidade_centavos: number }[]).map((m) => ({
        faixa_id: nova.id,
        plano_id: m.plano_id,
        mensalidade_centavos: m.mensalidade_centavos,
      }));
      if (mensalidades.length) await supabase.from("faixa_mensalidades").insert(mensalidades);
    }
  }
  invalidar("/config/tabelas");
  return { ok: true, id };
}

export async function excluirTabela(id: string): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const { error } = await supabase.from("tabelas").delete().eq("id", id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir a tabela"));
  invalidar("/config/tabelas");
  return { ok: true };
}

const schemaFaixa = z
  .object({
    id: z.number().int().optional(),
    tabela_id: z.string(),
    categoria_id: z.string(),
    fipe_de_centavos: centavos,
    fipe_ate_centavos: centavos,
    adesao_centavos: centavos.nullable(),
    participacao_tipo: z.enum(["fixa", "percentual"]),
    participacao_centavos: centavos.nullable(),
    participacao_bps: z.number().int().min(0).max(10_000).nullable(),
    cobra_rastreador: z.boolean(),
    mensalidades: z.record(z.string(), centavos.nullable()),
  })
  .refine((f) => f.fipe_ate_centavos >= f.fipe_de_centavos, "O valor final da faixa precisa ser maior que o inicial")
  .refine(
    (f) => (f.participacao_tipo === "fixa" ? f.participacao_centavos != null : f.participacao_bps != null),
    "Informe o valor da participação",
  );

export async function salvarFaixa(args: z.input<typeof schemaFaixa>): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const p = schemaFaixa.safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);
  const f = p.data;

  // Faixas da mesma categoria não podem se sobrepor (as duas pontas são da faixa).
  const { data: outras } = await supabase
    .from("faixas")
    .select("id, fipe_de_centavos, fipe_ate_centavos")
    .eq("tabela_id", f.tabela_id)
    .eq("categoria_id", f.categoria_id);
  const sobreposta = (outras ?? []).find(
    (o) =>
      o.id !== f.id &&
      Number(o.fipe_de_centavos) <= f.fipe_ate_centavos &&
      f.fipe_de_centavos <= Number(o.fipe_ate_centavos),
  );
  if (sobreposta) return falha("Essa faixa se sobrepõe a outra da mesma categoria.");

  const dados = {
    tabela_id: f.tabela_id,
    categoria_id: f.categoria_id,
    fipe_de_centavos: f.fipe_de_centavos,
    fipe_ate_centavos: f.fipe_ate_centavos,
    adesao_centavos: f.adesao_centavos,
    participacao_tipo: f.participacao_tipo,
    participacao_centavos: f.participacao_tipo === "fixa" ? f.participacao_centavos : null,
    participacao_bps: f.participacao_tipo === "percentual" ? f.participacao_bps : null,
    cobra_rastreador: f.cobra_rastreador,
  };

  let faixaId = f.id;
  if (faixaId) {
    const { error } = await supabase.from("faixas").update(dados).eq("id", faixaId);
    if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar a faixa"));
  } else {
    const { data, error } = await supabase.from("faixas").insert(dados).select("id").single();
    if (error) return falha(mensagemDoBanco(error, "Não foi possível criar a faixa"));
    faixaId = data.id;
  }

  await supabase.from("faixa_mensalidades").delete().eq("faixa_id", faixaId);
  const mensalidades = Object.entries(f.mensalidades)
    .filter(([, v]) => v != null)
    .map(([plano, v]) => ({ faixa_id: faixaId, plano_id: plano, mensalidade_centavos: v as number }));
  if (mensalidades.length) {
    const { error } = await supabase.from("faixa_mensalidades").insert(mensalidades);
    if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar as mensalidades"));
  }
  invalidar(`/config/tabelas/${f.tabela_id}`);
  return { ok: true };
}

export async function excluirFaixa(args: { id: number; tabela_id: string }): Promise<Resultado> {
  const { erro, supabase } = await comoAdmin();
  if (!supabase) return falha(erro!);
  const { error } = await supabase.from("faixas").delete().eq("id", args.id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível excluir a faixa"));
  invalidar(`/config/tabelas/${args.tabela_id}`);
  return { ok: true };
}
