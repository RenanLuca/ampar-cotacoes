import "server-only";

import { unstable_cache } from "next/cache";

import { criarClienteAdmin } from "@/lib/supabase/admin";

import type {
  Adicional,
  Base,
  Catalogo,
  Categoria,
  ComposicaoPlano,
  Faixa,
  FonteDados,
  MarcaNaLista,
  Plano,
  Regional,
  Servico,
  Tabela,
  TipoVeiculo,
} from "./tipos";

export const TAG_CATALOGO = "catalogo";

type Cliente = ReturnType<typeof criarClienteAdmin>;

/** Lê todas as linhas de uma tabela, em páginas de 1000 (limite do PostgREST). */
async function lerTudo<T>(cliente: Cliente, tabela: string, colunas: string, ordem: string[] = []): Promise<T[]> {
  const linhas: T[] = [];
  const pagina = 1000;
  for (let inicio = 0; ; inicio += pagina) {
    let consulta = cliente.from(tabela).select(colunas);
    for (const coluna of ordem) consulta = consulta.order(coluna, { ascending: true });
    const { data, error } = await consulta.range(inicio, inicio + pagina - 1);
    if (error) throw new Error(`Erro ao ler ${tabela}: ${error.message}`);
    linhas.push(...((data ?? []) as T[]));
    if (!data || data.length < pagina) break;
  }
  return linhas;
}

async function montarCatalogo(): Promise<Catalogo> {
  const db = criarClienteAdmin();

  const [
    regionais,
    ufs,
    bases,
    baseRegionais,
    categorias,
    servicos,
    adicionais,
    conflitos,
    planos,
    planoRegionais,
    planoServicos,
    planoAdicionais,
    tabelas,
    faixas,
    mensalidades,
  ] = await Promise.all([
    lerTudo<{ id: string; nome: string }>(db, "regionais", "id, nome", ["nome"]),
    lerTudo<{ uf: string; regional_id: string }>(db, "regional_ufs", "uf, regional_id", ["uf"]),
    lerTudo<{ id: string; nome: string; publico: string }>(db, "bases", "id, nome, publico", ["nome"]),
    lerTudo<{ base_id: string; regional_id: string }>(db, "base_regionais", "base_id, regional_id"),
    lerTudo<Categoria>(db, "categorias", "id, nome, tipo_veiculo, desempate", ["desempate"]),
    lerTudo<Servico>(db, "servicos", "id, nome, tipo", ["nome"]),
    lerTudo<{ id: string; nome: string; preco_centavos: number }>(db, "adicionais", "id, nome, preco_centavos", ["nome"]),
    lerTudo<{ adicional_id: string; conflita_com: string }>(db, "adicional_conflitos", "adicional_id, conflita_com"),
    lerTudo<{ id: string; nome: string; descricao: string; tipo_veiculo: TipoVeiculo; ordem: number }>(
      db,
      "planos",
      "id, nome, descricao, tipo_veiculo, ordem",
      ["ordem"],
    ),
    lerTudo<{ plano_id: string; regional_id: string }>(db, "plano_regionais", "plano_id, regional_id"),
    lerTudo<{ plano_id: string; regional_id: string; servico_id: string; detalhe: string | null; ordem: number }>(
      db,
      "plano_servicos",
      "plano_id, regional_id, servico_id, detalhe, ordem",
      ["plano_id", "regional_id", "ordem"],
    ),
    lerTudo<{ plano_id: string; regional_id: string; adicional_id: string; preco_centavos: number; ordem: number }>(
      db,
      "plano_adicionais",
      "plano_id, regional_id, adicional_id, preco_centavos, ordem",
      ["plano_id", "regional_id", "ordem"],
    ),
    lerTudo<{
      id: string;
      regional_id: string;
      nome: string;
      vigente_de: string;
      vigente_ate: string | null;
      adesao_padrao_centavos: number;
      lista_id: string;
    }>(db, "tabelas", "id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_id", ["vigente_de"]),
    lerTudo<{
      id: number;
      tabela_id: string;
      categoria_id: string;
      fipe_de_centavos: number;
      fipe_ate_centavos: number;
      adesao_centavos: number | null;
      participacao_tipo: "fixa" | "percentual";
      participacao_centavos: number | null;
      participacao_bps: number | null;
      cobra_rastreador: boolean;
    }>(
      db,
      "faixas",
      "id, tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos, adesao_centavos, participacao_tipo, participacao_centavos, participacao_bps, cobra_rastreador",
      ["tabela_id", "categoria_id", "fipe_de_centavos"],
    ),
    lerTudo<{ faixa_id: number; plano_id: string; mensalidade_centavos: number }>(
      db,
      "faixa_mensalidades",
      "faixa_id, plano_id, mensalidade_centavos",
    ),
  ]);

  const agrupar = <T, K extends string | number>(lista: T[], chave: (item: T) => K) => {
    const mapa = new Map<K, T[]>();
    for (const item of lista) {
      const k = chave(item);
      const grupo = mapa.get(k);
      if (grupo) grupo.push(item);
      else mapa.set(k, [item]);
    }
    return mapa;
  };

  const ufsPorRegional = agrupar(ufs, (u) => u.regional_id);
  const regionaisPorBase = agrupar(baseRegionais, (b) => b.base_id);
  const conflitosPorAdicional = agrupar(conflitos, (c) => c.adicional_id);
  const regionaisPorPlano = agrupar(planoRegionais, (p) => p.plano_id);
  const servicosPorPlano = agrupar(planoServicos, (p) => `${p.plano_id}|${p.regional_id}`);
  const adicionaisPorPlano = agrupar(planoAdicionais, (p) => `${p.plano_id}|${p.regional_id}`);
  const faixasPorTabela = agrupar(faixas, (f) => f.tabela_id);
  const mensalidadesPorFaixa = agrupar(mensalidades, (m) => m.faixa_id);

  const regionaisCat: Regional[] = regionais.map((r) => ({
    id: r.id,
    nome: r.nome,
    ufs: (ufsPorRegional.get(r.id) ?? []).map((u) => u.uf),
  }));

  const basesCat: Base[] = bases.map((b) => ({
    ...b,
    regionais: (regionaisPorBase.get(b.id) ?? []).map((r) => r.regional_id),
  }));

  const adicionaisCat: Adicional[] = adicionais.map((a) => ({
    ...a,
    conflita_com: (conflitosPorAdicional.get(a.id) ?? []).map((c) => c.conflita_com),
  }));

  const planosCat: Plano[] = planos.map((p) => {
    const composicao: Record<string, ComposicaoPlano> = {};
    for (const r of regionais) {
      const servicosR = servicosPorPlano.get(`${p.id}|${r.id}`) ?? [];
      const adicionaisR = adicionaisPorPlano.get(`${p.id}|${r.id}`) ?? [];
      composicao[r.id] = {
        servicos: servicosR.map((s) => ({ servico: s.servico_id, detalhe: s.detalhe })),
        adicionais: adicionaisR.map((a) => ({ adicional: a.adicional_id, preco_centavos: a.preco_centavos })),
      };
    }
    return {
      ...p,
      regionais: (regionaisPorPlano.get(p.id) ?? []).map((r) => r.regional_id),
      composicao,
    };
  });

  const tabelasCat: Tabela[] = tabelas.map((t) => ({
    id: t.id,
    regional: t.regional_id,
    nome: t.nome,
    vigente_de: t.vigente_de,
    vigente_ate: t.vigente_ate,
    adesao_padrao_centavos: t.adesao_padrao_centavos,
    lista_de_veiculos: t.lista_id,
    faixas: (faixasPorTabela.get(t.id) ?? []).map(
      (f): Faixa => ({
        categoria: f.categoria_id,
        fipe_de_centavos: Number(f.fipe_de_centavos),
        fipe_ate_centavos: Number(f.fipe_ate_centavos),
        adesao_centavos: f.adesao_centavos,
        participacao:
          f.participacao_tipo === "fixa"
            ? { tipo: "fixa", centavos: f.participacao_centavos ?? 0 }
            : { tipo: "percentual", bps: f.participacao_bps ?? 0 },
        cobra_rastreador: f.cobra_rastreador,
        mensalidades: Object.fromEntries(
          (mensalidadesPorFaixa.get(f.id) ?? []).map((m) => [m.plano_id, m.mensalidade_centavos]),
        ),
      }),
    ),
  }));

  return {
    regionais: regionaisCat,
    bases: basesCat,
    categorias,
    servicos,
    adicionais: adicionaisCat,
    planos: planosCat,
    tabelas: tabelasCat,
  };
}

/** Catálogo em cache no servidor; a Configuração invalida com revalidateTag(TAG_CATALOGO). */
export const lerCatalogo = unstable_cache(montarCatalogo, ["catalogo-v1"], {
  tags: [TAG_CATALOGO],
  revalidate: 3600,
});

async function marcaNaLista(listaId: string, marcaNormalizada: string): Promise<MarcaNaLista[]> {
  const db = criarClienteAdmin();
  const { data, error } = await db
    .from("lista_marcas")
    .select("categoria_id, marca, ano_minimo, familias, versoes")
    .eq("lista_id", listaId)
    .eq("marca_norm", marcaNormalizada);
  if (error) throw new Error(`Erro ao ler a lista de veículos: ${error.message}`);
  return (data ?? []).map((m) => ({
    categoria: m.categoria_id as string,
    marca: m.marca as string,
    ano_minimo: m.ano_minimo as number | null,
    familias: (m.familias as string[]) ?? [],
    versoes: (m.versoes as string[]) ?? [],
  }));
}

/** Fonte de dados de produção: catálogo em cache + lista de veículos por marca. */
export function criarFonteSupabase(): FonteDados {
  return { catalogo: lerCatalogo, marcaNaLista };
}
