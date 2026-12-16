import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { compararComEsperado, paraFormatoEsperado, type CasoDeConferencia } from "./conferencia";
import { dividirArredondando, lerValorEmCentavos, percentualDaFipe } from "./dinheiro";
import { criarFonteJson, type DadosJson } from "./fonte-json";
import { cotar } from "./motor";
import { normalizar } from "./normalizar";
import type { EntradaCotacao, ResultadoOk } from "./tipos";

const bruto = JSON.parse(readFileSync(join(process.cwd(), "docs", "dados.json"), "utf8"));
const dados = bruto as DadosJson;
const casos = bruto.casos_de_conferencia.casos as CasoDeConferencia[];
const fonte = criarFonteJson(dados);

/** Cópia profunda dos dados para testes que alteram a configuração. */
function fonteCom(alterar: (d: DadosJson) => void) {
  const copia = structuredClone(dados);
  alterar(copia);
  return criarFonteJson(copia);
}

const BASE: EntradaCotacao = {
  data: "2026-12-14",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro",
  marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.",
  ano_modelo: 2018,
  valor_fipe_centavos: 7782900,
};

describe("casos de conferência do dados.json", () => {
  it.each(casos.map((c) => [c.id, c] as const))("%s bate ao centavo", async (_id, caso) => {
    const resultado = await cotar(caso.entrada, fonte);
    const divergencias = compararComEsperado(paraFormatoEsperado(resultado), caso.esperado);
    expect(divergencias).toEqual([]);
  });
});

describe("dinheiro e normalização", () => {
  it("R17: meio centavo arredonda pra cima", () => {
    expect(percentualDaFipe(2580150, 700)).toBe(180611); // 1.806,105 → 1.806,11
    expect(percentualDaFipe(7782900, 700)).toBe(544803);
    expect(dividirArredondando(26467 * 90, 100)).toBe(23820); // 238,203 → 238,20
    expect(dividirArredondando(5, 10)).toBe(1);
    expect(dividirArredondando(4, 10)).toBe(0);
  });

  it("R7: normaliza marca e modelo", () => {
    expect(normalizar("VW - VolksWagen")).toBe("VWVOLKSWAGEN");
    expect(normalizar("Toro Freedom 2.0 16V")).toBe("TOROFREEDOM2016V");
    expect(normalizar("CITROËN")).toBe("CITROEN");
  });

  it("lê valores digitados em reais", () => {
    expect(lerValorEmCentavos("R$ 77.829,00")).toBe(7782900);
    expect(lerValorEmCentavos("15000")).toBe(1500000);
    expect(lerValorEmCentavos("1.806,11")).toBe(180611);
    expect(lerValorEmCentavos("abc")).toBeNull();
  });
});

describe("regional (R1 a R3)", () => {
  it("R1: UF em minúscula funciona", async () => {
    const r = await cotar({ ...BASE, uf: "sp" }, fonte);
    expect(r.status).toBe("ok");
  });

  it("R1: UF fora de qualquer regional é erro", async () => {
    const r = await cotar({ ...BASE, uf: "XX" }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "uf_sem_regional" });
  });

  it("R2: sem UF e base com várias regionais pede o estado", async () => {
    const r = await cotar({ ...BASE, uf: null }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "uf_obrigatoria" });
  });

  it("R2: sem UF e base com uma regional só usa ela", async () => {
    const f = fonteCom((d) => {
      d.bases.find((b) => b.id === "ligados-internos")!.regionais = ["sudeste"];
    });
    const r = await cotar({ ...BASE, uf: "" }, f);
    expect(r).toMatchObject({ status: "ok", regional: "sudeste" });
  });

  it("R3: base inexistente", async () => {
    const r = await cotar({ ...BASE, base: "nao-existe" }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "base_inexistente" });
  });

  it("R3: base sem a regional habilitada", async () => {
    const f = fonteCom((d) => {
      d.bases.find((b) => b.id === "ligados-internos")!.regionais = ["sul"];
    });
    const r = await cotar(BASE, f);
    expect(r).toMatchObject({ status: "erro", codigo: "regional_fora_da_base" });
  });
});

describe("tabela vigente (R4)", () => {
  it("as duas pontas da vigência valem", async () => {
    const ultimoDia = await cotar({ ...BASE, data: "2026-09-29" }, fonte);
    expect(ultimoDia).toMatchObject({ tabela: "sudeste-2026-09-18" });
    const primeiroDia = await cotar({ ...BASE, data: "2026-09-18" }, fonte);
    expect(primeiroDia).toMatchObject({ tabela: "sudeste-2026-09-18" });
    const novaTabela = await cotar({ ...BASE, data: "2026-09-30" }, fonte);
    expect(novaTabela).toMatchObject({ tabela: "sudeste-2026-09-30" });
  });

  it("antes de qualquer tabela é erro", async () => {
    const r = await cotar({ ...BASE, data: "2026-01-01" }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "sem_tabela_vigente" });
  });

  it("com duas vigentes, vale a de vigente_de mais recente", async () => {
    const f = fonteCom((d) => {
      d.tabelas.find((t) => t.id === "sudeste-2026-09-18")!.vigente_ate = null;
    });
    const r = await cotar({ ...BASE, data: "2026-12-14" }, f);
    expect(r).toMatchObject({ tabela: "sudeste-2026-09-30" });
  });
});

describe("categoria (R5 a R9)", () => {
  it("R8: família T-CROSS cai em caminhonete_especial", async () => {
    const r = await cotar(
      { ...BASE, marca: "VW - VolksWagen", modelo: "T-Cross Sense 200 TSI 1.0 Flex Aut.", valor_fipe_centavos: 9000000 },
      fonte,
    );
    expect(r).toMatchObject({ categoria: "caminhonete_especial" });
  });

  it("R8: família GOL cai em carro", async () => {
    const r = await cotar(
      { ...BASE, marca: "VW - VolksWagen", modelo: "Gol City (Trend) 1.0 Mi Total Flex 8V 4p", valor_fipe_centavos: 3000000 },
      fonte,
    );
    expect(r).toMatchObject({ categoria: "carro" });
  });

  it("R8: marca fora da lista não tem plano", async () => {
    const r = await cotar({ ...BASE, marca: "Marca Inventada", modelo: "Qualquer" }, fonte);
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "nao_coberto", categoria: null });
  });

  it("R8: versão exata vence família de outra categoria", async () => {
    const f = fonteCom((d) => {
      const lista = d.listas_de_veiculos["sudeste-2026-09-30"];
      lista.importado.push({ marca: "HYUNDAI", ano_minimo: null, familias: ["CRETA"], versoes: [] });
      lista.caminhonete_especial.push({
        marca: "Hyundai",
        ano_minimo: null,
        familias: [],
        versoes: ["Creta Attitude 1.6 16V Flex Aut."],
      });
    });
    const r = await cotar(BASE, f);
    expect(r).toMatchObject({ categoria: "caminhonete_especial" });
  });

  it("R8: família mais longa vence; empate vai pelo menor desempate", async () => {
    const f = fonteCom((d) => {
      const lista = d.listas_de_veiculos["sudeste-2026-09-30"];
      lista.carro = lista.carro.filter((m) => normalizar(m.marca) !== "HYUNDAI");
      lista.carro.push({ marca: "Hyundai", ano_minimo: null, familias: ["CRETA ATTITUDE"], versoes: [] });
      lista.importado.push({ marca: "Hyundai", ano_minimo: null, familias: ["CRETA"], versoes: [] });
    });
    expect(await cotar(BASE, f)).toMatchObject({ categoria: "carro" });

    const empate = fonteCom((d) => {
      const lista = d.listas_de_veiculos["sudeste-2026-09-30"];
      lista.carro = lista.carro.filter((m) => normalizar(m.marca) !== "HYUNDAI");
      lista.carro.push({ marca: "Hyundai", ano_minimo: null, familias: ["CRETA"], versoes: [] });
      lista.importado.push({ marca: "Hyundai", ano_minimo: null, familias: ["CRETA"], versoes: [] });
    });
    // importado (desempate 3) vence carro (desempate 4)
    expect(await cotar(BASE, empate)).toMatchObject({ categoria: "importado" });
  });

  it("R9: ano abaixo do mínimo da marca fica fora da tabela, com o ano que cobre", async () => {
    const f = fonteCom((d) => {
      const m = d.listas_de_veiculos["sudeste-2026-09-30"].carro.find((x) => normalizar(x.marca) === "HYUNDAI")!;
      m.ano_minimo = 2019;
    });
    const r = await cotar(BASE, f);
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "ano_nao_coberto", cobre_desde: 2019 });
    const semAno = await cotar({ ...BASE, ano_modelo: null }, f);
    expect(semAno.status).toBe("ok");
  });

  it("R5/R10: caminhão vai direto pra caminhão e sai sem faixa", async () => {
    const r = await cotar({ ...BASE, tipo: "caminhao", marca: "Scania", modelo: "R 450" }, fonte);
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "sem_faixa", categoria: "caminhao" });
  });
});

describe("faixa e teto (R10 e R11)", () => {
  it("R11: acima do teto não cota e informa o teto", async () => {
    const r = await cotar({ ...BASE, valor_fipe_centavos: 15000001 }, fonte);
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "acima_do_teto", teto_centavos: 15000000 });
  });

  it("R10: exatamente no teto ainda cota", async () => {
    const r = await cotar({ ...BASE, valor_fipe_centavos: 15000000 }, fonte);
    expect(r.status).toBe("ok");
  });
});

describe("planos (R12 e R13)", () => {
  it("R13: plano escolhido fora dos disponíveis é erro", async () => {
    const r = await cotar({ ...BASE, plano: "motocicleta" }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "plano_indisponivel" });
  });

  it("R13: faixa sem plano é erro", async () => {
    const f = fonteCom((d) => {
      for (const p of d.planos) p.regionais = p.regionais.filter((x) => x !== "sudeste");
    });
    const r = await cotar(BASE, f);
    expect(r).toMatchObject({ status: "erro", codigo: "sem_plano_na_faixa" });
  });
});

describe("adicionais, cupom e adesão (R19 a R24)", () => {
  it("R19: adicional que não existe é ignorado", async () => {
    const r = (await cotar({ ...BASE, adicionais: { essencial: ["nao_existe"] } }, fonte)) as ResultadoOk;
    expect(r.planos[0].adicionais_marcados).toEqual([]);
    expect(r.planos[0].mensalidade_final_centavos).toBe(27505);
  });

  it("R21: adicionais conflitantes no mesmo plano é erro", async () => {
    const f = fonteCom((d) => {
      d.adicionais.find((a) => a.id === "carro_reserva_mais_15_dias")!.conflita_com = ["carro_reserva_mais_30_dias"];
    });
    const r = await cotar(
      { ...BASE, adicionais: { essencial: ["carro_reserva_mais_15_dias", "carro_reserva_mais_30_dias"] } },
      f,
    );
    expect(r).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("R22: cupom fora de 5, 10 ou 15 é entrada inválida", async () => {
    const r = await cotar({ ...BASE, cupom_pct: 20 }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "entrada_invalida" });
  });

  it("R22: cupom incide sobre tabela + adicionais e não mexe na adesão", async () => {
    const r = (await cotar(
      { ...BASE, cupom_pct: 15, adicionais: { principal: ["vidros_75"] } },
      fonte,
    )) as ResultadoOk;
    const principal = r.planos.find((p) => p.plano === "principal")!;
    const vidros = principal.adicionais_oferecidos.find((a) => a.id === "vidros_75")!;
    const bruto = principal.mensalidade_original_centavos + vidros.preco_centavos;
    expect(principal.mensalidade_final_centavos).toBe(dividirArredondando(bruto * 85, 100));
    expect(principal.adesao_final_centavos).toBe(24999);
    expect(r.participacao.valor_centavos).toBe(544803);
  });

  it("R23: adesão combinada por plano; a da cotação é a do plano escolhido", async () => {
    const r = (await cotar({ ...BASE, plano: "principal", adesoes: { principal: 0, essencial: 10000 } }, fonte)) as ResultadoOk;
    expect(r.planos.find((p) => p.plano === "essencial")).toMatchObject({
      adesao_original_centavos: 24999,
      adesao_final_centavos: 10000,
    });
    expect(r.adesao_final_centavos).toBe(0);
    expect(r.adesao_original_centavos).toBe(24999);

    const semEscolha = (await cotar({ ...BASE, adesoes: { principal: 0 } }, fonte)) as ResultadoOk;
    expect(semEscolha.adesao_final_centavos).toBe(24999);
  });

  it("R23: adesão negativa é entrada inválida", async () => {
    const r = await cotar({ ...BASE, adesoes: { principal: -1 } }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "entrada_invalida" });
  });
});

describe("serviços e validade (R18 e R25)", () => {
  it("R18: serviço com detalhe vira 'nome — detalhe'", async () => {
    const r = (await cotar(BASE, fonte)) as ResultadoOk;
    const principal = r.planos.find((p) => p.plano === "principal")!;
    const guincho = principal.servicos.find((s) => s.id === "guincho_reboque")!;
    expect(guincho.texto).toBe(`${guincho.nome} — 500km de ida e 500km de volta`);
  });

  it("R25: validade vira o mês", async () => {
    const r = await cotar({ ...BASE, data: "2026-12-28" }, fonte);
    expect(r).toMatchObject({ valida_ate: "2027-01-04" });
  });

  it("data inválida é entrada inválida", async () => {
    const r = await cotar({ ...BASE, data: "2026-02-30" }, fonte);
    expect(r).toMatchObject({ status: "erro", codigo: "entrada_invalida" });
  });
});
