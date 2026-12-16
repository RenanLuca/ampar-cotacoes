// Motor de cotação: aplica as regras R1 a R25 do playbook.md.
// É puro: não conhece banco nem Next. Os dados chegam por uma FonteDados.

import { aplicarCupom, formatarCentavos, percentualDaFipe } from "./dinheiro";
import { normalizar } from "./normalizar";
import type {
  Catalogo,
  Categoria,
  CodigoErro,
  EntradaCotacao,
  Faixa,
  FonteDados,
  MarcaNaLista,
  MotivoForaDaTabela,
  PlanoCotado,
  Regional,
  ResultadoCotacao,
  ResultadoErro,
  ResultadoForaDaTabela,
  Tabela,
} from "./tipos";

export const CUPONS_VALIDOS = [5, 10, 15] as const;
export const DIAS_DE_VALIDADE = 7;

const MENSAGENS_ERRO: Record<CodigoErro, string> = {
  entrada_invalida: "Dados da cotação inválidos",
  base_inexistente: "Base não encontrada",
  uf_sem_regional: "Esse estado não pertence a nenhuma regional",
  uf_obrigatoria: "Escolha o estado de circulação",
  regional_fora_da_base: "A base não atende a regional desse estado",
  sem_tabela_vigente: "Não há tabela de preços vigente nessa data para a regional",
  sem_plano_na_faixa: "Nenhum plano tem preço nessa faixa",
  plano_indisponivel: "O plano escolhido não está disponível para esse veículo",
  adicionais_conflitantes: "Esses adicionais não podem ser contratados juntos",
};

function erro(codigo: CodigoErro, detalhe?: string): ResultadoErro {
  return {
    status: "erro",
    codigo,
    mensagem: detalhe ? `${MENSAGENS_ERRO[codigo]}: ${detalhe}` : MENSAGENS_ERRO[codigo],
  };
}

// ---------------------------------------------------------------------------
// Datas (AAAA-MM-DD)

const RE_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

export function dataValida(data: string): boolean {
  const m = RE_DATA.exec(data);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === data;
}

export function somarDias(data: string, dias: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return dt.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Validação da entrada

function validarEntrada(e: EntradaCotacao): ResultadoErro | null {
  if (!e || typeof e !== "object") return erro("entrada_invalida");
  if (typeof e.data !== "string" || !dataValida(e.data)) {
    return erro("entrada_invalida", "data deve ser AAAA-MM-DD");
  }
  if (!["carro", "moto", "caminhao"].includes(e.tipo)) {
    return erro("entrada_invalida", "tipo deve ser carro, moto ou caminhao");
  }
  if (typeof e.marca !== "string" || typeof e.modelo !== "string") {
    return erro("entrada_invalida", "marca e modelo são obrigatórios");
  }
  if (!Number.isSafeInteger(e.valor_fipe_centavos) || e.valor_fipe_centavos < 0) {
    return erro("entrada_invalida", "valor FIPE deve ser um inteiro em centavos");
  }
  if (e.ano_modelo != null && !Number.isInteger(e.ano_modelo)) {
    return erro("entrada_invalida", "ano do modelo deve ser um número inteiro");
  }
  if (e.cupom_pct != null && !(CUPONS_VALIDOS as readonly number[]).includes(e.cupom_pct)) {
    return erro("entrada_invalida", "cupom deve ser de 5, 10 ou 15%");
  }
  if (e.adesoes != null) {
    if (typeof e.adesoes !== "object") return erro("entrada_invalida", "adesões combinadas inválidas");
    for (const valor of Object.values(e.adesoes)) {
      if (!Number.isSafeInteger(valor) || valor < 0) {
        return erro("entrada_invalida", "adesão combinada deve ser um inteiro de zero pra cima");
      }
    }
  }
  if (e.adicionais != null) {
    if (typeof e.adicionais !== "object") return erro("entrada_invalida", "adicionais inválidos");
    for (const lista of Object.values(e.adicionais)) {
      if (!Array.isArray(lista)) return erro("entrada_invalida", "adicionais inválidos");
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// R1 a R3: regional

function resolverRegional(
  e: EntradaCotacao,
  cat: Catalogo,
): { regional: Regional } | ResultadoErro {
  const base = cat.bases.find((b) => b.id === e.base);
  if (!base) return erro("base_inexistente");

  const uf = (e.uf ?? "").trim().toUpperCase();
  let regional: Regional | undefined;

  if (uf) {
    regional = cat.regionais.find((r) => r.ufs.some((u) => u.toUpperCase() === uf));
    if (!regional) return erro("uf_sem_regional");
  } else {
    // R2: sem estado, só se a base trabalha com uma regional só.
    if (base.regionais.length !== 1) return erro("uf_obrigatoria");
    regional = cat.regionais.find((r) => r.id === base.regionais[0]);
    if (!regional) return erro("uf_obrigatoria");
  }

  if (!base.regionais.includes(regional.id)) return erro("regional_fora_da_base");
  return { regional };
}

// ---------------------------------------------------------------------------
// R4: tabela vigente

export function tabelaVigente(tabelas: Tabela[], regionalId: string, data: string): Tabela | null {
  const candidatas = tabelas.filter(
    (t) =>
      t.regional === regionalId &&
      t.vigente_de <= data &&
      (t.vigente_ate == null || t.vigente_ate === "" || data <= t.vigente_ate),
  );
  if (candidatas.length === 0) return null;
  return candidatas.reduce((a, b) => (b.vigente_de > a.vigente_de ? b : a));
}

// ---------------------------------------------------------------------------
// R5 a R8: categoria pela lista de veículos

type Achado = { categoria: Categoria; marca: MarcaNaLista; tipo: "versao" | "familia"; tamanho: number };

export function categoriaPelaLista(
  modelo: string,
  candidatas: Categoria[],
  marcas: MarcaNaLista[],
): Achado | null {
  const modeloNorm = normalizar(modelo);
  const achados: Achado[] = [];

  for (const categoria of candidatas) {
    // A marca pode aparecer mais de uma vez na mesma categoria (ex.: grafias diferentes).
    const daCategoria = marcas.filter((m) => m.categoria === categoria.id);
    if (daCategoria.length === 0) continue;

    const versao = daCategoria.find(
      (m) => modeloNorm && m.versoes.some((v) => normalizar(v) === modeloNorm),
    );
    if (versao) {
      achados.push({ categoria, marca: versao, tipo: "versao", tamanho: modeloNorm.length });
      continue;
    }

    let melhor: { marca: MarcaNaLista; tamanho: number } | null = null;
    for (const marca of daCategoria) {
      for (const familia of marca.familias) {
        const f = normalizar(familia);
        if (f && modeloNorm.startsWith(f) && f.length > (melhor?.tamanho ?? 0)) {
          melhor = { marca, tamanho: f.length };
        }
      }
    }
    if (melhor) achados.push({ categoria, marca: melhor.marca, tipo: "familia", tamanho: melhor.tamanho });
  }

  if (achados.length === 0) return null;

  // 1) versão vence família; 2) família mais longa; 3) menor desempate.
  achados.sort((a, b) => {
    if (a.tipo !== b.tipo) return a.tipo === "versao" ? -1 : 1;
    if (a.tipo === "familia" && a.tamanho !== b.tamanho) return b.tamanho - a.tamanho;
    return a.categoria.desempate - b.categoria.desempate;
  });
  return achados[0];
}

// ---------------------------------------------------------------------------
// Mensagens de "fora da tabela"

function mensagemFora(
  motivo: MotivoForaDaTabela,
  categoria: Categoria | null,
  teto: number | null,
  cobreDesde: number | null,
): string {
  switch (motivo) {
    case "nao_coberto":
      return "Sem plano disponível para esse veículo";
    case "ano_nao_coberto":
      return `Ano não coberto: essa marca é coberta a partir de ${cobreDesde}`;
    case "sem_faixa":
      return `Sem faixa de preço para ${categoria?.nome ?? "essa categoria"} nesta tabela`;
    case "acima_do_teto":
      return `Acima do teto: ${categoria?.nome ?? "essa categoria"} é cotada até ${formatarCentavos(teto ?? 0)}`;
  }
}

// ---------------------------------------------------------------------------
// Cotação

export async function cotar(entrada: EntradaCotacao, fonte: FonteDados): Promise<ResultadoCotacao> {
  const invalida = validarEntrada(entrada);
  if (invalida) return invalida;

  const cat = await fonte.catalogo();

  // R1 a R3
  const r = resolverRegional(entrada, cat);
  if ("status" in r) return r;
  const { regional } = r;

  // R4
  const tabela = tabelaVigente(cat.tabelas, regional.id, entrada.data);
  if (!tabela) return erro("sem_tabela_vigente");

  const validaAte = somarDias(entrada.data, DIAS_DE_VALIDADE);

  const fora = (
    motivo: MotivoForaDaTabela,
    categoria: Categoria | null,
    teto: number | null = null,
    cobreDesde: number | null = null,
  ): ResultadoForaDaTabela => ({
    status: "fora_da_tabela",
    regional: regional.id,
    regional_nome: regional.nome,
    tabela: tabela.id,
    tabela_nome: tabela.nome,
    categoria: categoria?.id ?? null,
    categoria_nome: categoria?.nome ?? null,
    motivo,
    mensagem: mensagemFora(motivo, categoria, teto, cobreDesde),
    teto_centavos: teto,
    cobre_desde: cobreDesde,
    valida_ate: validaAte,
  });

  // R5 a R9: categoria
  let categoria: Categoria;
  const doTipo = cat.categorias.filter((c) => c.tipo_veiculo === entrada.tipo);

  if (entrada.tipo === "caminhao") {
    // R5: caminhão vai direto pra categoria caminhão, sem consultar lista.
    const caminhao = [...doTipo].sort((a, b) => a.desempate - b.desempate)[0];
    if (!caminhao) return fora("sem_faixa", null);
    categoria = caminhao;
  } else {
    const marcaNorm = normalizar(entrada.marca);
    const marcas = marcaNorm ? await fonte.marcaNaLista(tabela.lista_de_veiculos, marcaNorm) : [];
    const achado = categoriaPelaLista(entrada.modelo, doTipo, marcas);
    if (!achado) return fora("nao_coberto", null);
    categoria = achado.categoria;

    // R9: ano mínimo da marca na categoria.
    const anoMinimo = achado.marca.ano_minimo;
    if (anoMinimo != null && entrada.ano_modelo != null && entrada.ano_modelo < anoMinimo) {
      return fora("ano_nao_coberto", categoria, null, anoMinimo);
    }
  }

  // R10 e R11: faixa e teto
  const faixasDaCategoria = tabela.faixas.filter((f) => f.categoria === categoria.id);
  if (faixasDaCategoria.length === 0) return fora("sem_faixa", categoria);

  const teto = Math.max(...faixasDaCategoria.map((f) => f.fipe_ate_centavos));
  const valor = entrada.valor_fipe_centavos;
  if (valor > teto) return fora("acima_do_teto", categoria, teto);

  const faixa: Faixa | undefined = faixasDaCategoria.find(
    (f) => f.fipe_de_centavos <= valor && valor <= f.fipe_ate_centavos,
  );
  if (!faixa) return fora("sem_faixa", categoria);

  // R12 e R13: planos
  const planos = cat.planos
    .filter((p) => faixa.mensalidades[p.id] != null && p.regionais.includes(regional.id))
    .sort((a, b) => a.ordem - b.ordem);
  if (planos.length === 0) return erro("sem_plano_na_faixa");

  const planoEscolhido = entrada.plano ? entrada.plano.trim().toLowerCase() : null;
  if (planoEscolhido && !planos.some((p) => p.id === planoEscolhido)) {
    return erro("plano_indisponivel");
  }

  // R14 a R16
  const adesaoTabela = faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;
  const participacao =
    faixa.participacao.tipo === "fixa"
      ? { tipo: "fixa" as const, bps: null, valor_centavos: faixa.participacao.centavos }
      : {
          tipo: "percentual" as const,
          bps: faixa.participacao.bps,
          valor_centavos: percentualDaFipe(valor, faixa.participacao.bps),
        };

  const servicosPorId = new Map(cat.servicos.map((s) => [s.id, s]));
  const adicionaisPorId = new Map(cat.adicionais.map((a) => [a.id, a]));
  const cupom = entrada.cupom_pct ?? null;

  const planosCotados: PlanoCotado[] = [];
  for (const plano of planos) {
    const composicao = plano.composicao[regional.id] ?? { servicos: [], adicionais: [] };

    // R18: serviços na ordem da composição.
    const servicos = composicao.servicos.map((item) => {
      const s = servicosPorId.get(item.servico);
      const nome = s?.nome ?? item.servico;
      const detalhe = item.detalhe ?? null;
      return { id: item.servico, nome, detalhe, texto: detalhe ? `${nome} — ${detalhe}` : nome };
    });

    // R19 e R20: adicionais oferecidos e marcados (os que não existem são ignorados).
    const pedidos = new Set((entrada.adicionais?.[plano.id] ?? []).map(String));
    const oferecidos = composicao.adicionais.map((item) => ({
      id: item.adicional,
      nome: adicionaisPorId.get(item.adicional)?.nome ?? item.adicional,
      preco_centavos: item.preco_centavos,
      marcado: pedidos.has(item.adicional),
    }));
    const marcados = oferecidos.filter((a) => a.marcado);

    // R21: adicionais que se excluem.
    for (let i = 0; i < marcados.length; i++) {
      for (let j = i + 1; j < marcados.length; j++) {
        const a = adicionaisPorId.get(marcados[i].id);
        const b = adicionaisPorId.get(marcados[j].id);
        if (a?.conflita_com.includes(marcados[j].id) || b?.conflita_com.includes(marcados[i].id)) {
          return erro("adicionais_conflitantes", `${marcados[i].nome} e ${marcados[j].nome}`);
        }
      }
    }

    const mensalidadeOriginal = faixa.mensalidades[plano.id];
    const adicionaisCentavos = marcados.reduce((soma, a) => soma + a.preco_centavos, 0);

    // R22 e R24: mensalidade final = (tabela + adicionais) − cupom.
    const mensalidadeFinal = aplicarCupom(mensalidadeOriginal + adicionaisCentavos, cupom);

    // R23: adesão combinada por plano.
    const combinada = entrada.adesoes?.[plano.id];
    const adesaoFinal = combinada != null ? combinada : adesaoTabela;

    planosCotados.push({
      plano: plano.id,
      nome: plano.nome,
      descricao: plano.descricao,
      selecionado: plano.id === planoEscolhido,
      servicos,
      qtd_servicos: servicos.length,
      adicionais_oferecidos: oferecidos,
      adicionais_marcados: marcados.map((a) => a.id),
      mensalidade_original_centavos: mensalidadeOriginal,
      adicionais_centavos: adicionaisCentavos,
      cupom_pct: cupom,
      mensalidade_final_centavos: mensalidadeFinal,
      adesao_original_centavos: adesaoTabela,
      adesao_final_centavos: adesaoFinal,
    });
  }

  const selecionado = planosCotados.find((p) => p.selecionado);

  return {
    status: "ok",
    regional: regional.id,
    regional_nome: regional.nome,
    tabela: tabela.id,
    tabela_nome: tabela.nome,
    categoria: categoria.id,
    categoria_nome: categoria.nome,
    faixa: [faixa.fipe_de_centavos, faixa.fipe_ate_centavos],
    participacao,
    cobra_rastreador: faixa.cobra_rastreador,
    plano_escolhido: selecionado?.plano ?? null,
    cupom_pct: cupom,
    adesao_original_centavos: adesaoTabela,
    adesao_final_centavos: selecionado ? selecionado.adesao_final_centavos : adesaoTabela,
    planos: planosCotados,
    valida_ate: validaAte,
  };
}
