// Converte o resultado do motor para o formato "esperado" dos casos de conferência
// do dados.json e compara campo a campo. Usado nos testes, na tela de Conferência e em /api/cotar.

import type { EntradaCotacao, ResultadoCotacao } from "./tipos";

export type CasoDeConferencia = {
  id: string;
  titulo: string;
  regras: string[];
  entrada: EntradaCotacao;
  esperado: Record<string, unknown>;
};

export function paraFormatoEsperado(r: ResultadoCotacao): Record<string, unknown> {
  if (r.status === "erro") {
    return { status: "erro", codigo: r.codigo, mensagem: r.mensagem };
  }
  if (r.status === "fora_da_tabela") {
    return {
      status: "fora_da_tabela",
      regional: r.regional,
      tabela: r.tabela,
      categoria: r.categoria,
      motivo: r.motivo,
      teto_centavos: r.teto_centavos,
      cobre_desde: r.cobre_desde,
    };
  }
  return {
    status: "ok",
    regional: r.regional,
    tabela: r.tabela,
    categoria: r.categoria,
    faixa: r.faixa,
    participacao: r.participacao,
    cobra_rastreador: r.cobra_rastreador,
    adesao_final_centavos: r.adesao_final_centavos,
    planos: r.planos.map((p) => ({
      plano: p.plano,
      selecionado: p.selecionado,
      qtd_servicos: p.qtd_servicos,
      adicionais_marcados: p.adicionais_marcados,
      mensalidade_original_centavos: p.mensalidade_original_centavos,
      adicionais_centavos: p.adicionais_centavos,
      mensalidade_final_centavos: p.mensalidade_final_centavos,
      adesao_original_centavos: p.adesao_original_centavos,
      adesao_final_centavos: p.adesao_final_centavos,
    })),
    valida_ate: r.valida_ate,
  };
}

export type Divergencia = { campo: string; esperado: unknown; obtido: unknown };

/** Compara só os campos que o esperado traz. Listas de ids são comparadas sem ordem. */
export function compararComEsperado(
  obtido: Record<string, unknown>,
  esperado: Record<string, unknown>,
  prefixo = "",
): Divergencia[] {
  const divergencias: Divergencia[] = [];
  for (const [chave, valorEsperado] of Object.entries(esperado)) {
    const campo = prefixo ? `${prefixo}.${chave}` : chave;
    const valorObtido = obtido?.[chave];
    divergencias.push(...compararValor(campo, valorObtido, valorEsperado));
  }
  return divergencias;
}

function compararValor(campo: string, obtido: unknown, esperado: unknown): Divergencia[] {
  if (Array.isArray(esperado)) {
    if (!Array.isArray(obtido) || obtido.length !== esperado.length) {
      return [{ campo, esperado, obtido }];
    }
    const deObjetos = esperado.some((v) => v && typeof v === "object");
    if (!deObjetos) {
      const ordenar = (l: unknown[]) => [...l].map(String).sort().join("|");
      const ehListaDeIds = esperado.every((v) => typeof v === "string");
      const igual = ehListaDeIds
        ? ordenar(esperado) === ordenar(obtido)
        : JSON.stringify(esperado) === JSON.stringify(obtido);
      return igual ? [] : [{ campo, esperado, obtido }];
    }
    return esperado.flatMap((item, i) =>
      compararComEsperado(obtido[i] as Record<string, unknown>, item as Record<string, unknown>, `${campo}[${i}]`),
    );
  }
  if (esperado && typeof esperado === "object") {
    if (!obtido || typeof obtido !== "object") return [{ campo, esperado, obtido }];
    return compararComEsperado(obtido as Record<string, unknown>, esperado as Record<string, unknown>, campo);
  }
  return Object.is(esperado ?? null, obtido ?? null) ? [] : [{ campo, esperado, obtido }];
}
