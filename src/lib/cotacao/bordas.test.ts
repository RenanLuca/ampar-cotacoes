// Testes de borda para os "casos que você não viu" (playbook, seção 8).
//
// Em vez de escolher alguns exemplos, varre o dados.json inteiro: toda tabela, toda categoria, toda
// faixa (nas duas pontas e no meio), todo veículo das listas. O valor esperado vem de um "oráculo":
// uma conta escrita aqui, direto do playbook, que não usa nenhuma função do motor. Se o motor e o
// oráculo discordarem em qualquer ponto, o teste mostra qual entrada quebrou.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { criarFonteJson, type DadosJson } from "./fonte-json";
import { cotar } from "./motor";
import type { EntradaCotacao, ResultadoOk, TipoVeiculo } from "./tipos";

const dados = JSON.parse(readFileSync(join(process.cwd(), "docs", "dados.json"), "utf8")) as DadosJson;
const fonte = criarFonteJson(dados);

// ---------------------------------------------------------------------------
// Oráculo: o playbook escrito de novo, do jeito mais direto possível.

/** R7, escrita de outro jeito: decompõe, joga fora o que não é A-Z ou 0-9. */
const norm = (s: string) =>
  s
    .normalize("NFKD")
    .toUpperCase()
    .split("")
    .filter((c) => (c >= "A" && c <= "Z") || (c >= "0" && c <= "9"))
    .join("");

/** R17: meio centavo pra cima, só com inteiros. */
const metadeParaCima = (numerador: number, divisor: number) => Math.floor((2 * numerador + divisor) / (2 * divisor));

const somarDias = (iso: string, dias: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

const CATEGORIAS_DO_TIPO: Record<TipoVeiculo, string[]> = {
  carro: dados.categorias.filter((c) => c.tipo_veiculo === "carro").map((c) => c.id),
  moto: dados.categorias.filter((c) => c.tipo_veiculo === "moto").map((c) => c.id),
  caminhao: ["caminhao"],
};
const desempate = (cat: string) => dados.categorias.find((c) => c.id === cat)!.desempate;

/** R8 pelo oráculo: devolve a categoria esperada (ou null, se não cobre). */
function categoriaEsperada(listaId: string, tipo: TipoVeiculo, marca: string, modelo: string) {
  const lista = dados.listas_de_veiculos[listaId] as Record<string, { marca: string; familias: string[]; versoes: string[] }[]>;
  const m = norm(modelo);
  let melhor: { cat: string; nivel: number; tamanho: number } | null = null;
  for (const cat of CATEGORIAS_DO_TIPO[tipo]) {
    for (const entrada of lista[cat] ?? []) {
      if (norm(entrada.marca) !== norm(marca)) continue;
      const candidatos = [
        ...entrada.versoes.filter((v) => norm(v) === m).map((v) => ({ nivel: 2, tamanho: norm(v).length })),
        ...entrada.familias.filter((f) => norm(f) && m.startsWith(norm(f))).map((f) => ({ nivel: 1, tamanho: norm(f).length })),
      ];
      for (const c of candidatos) {
        const atual = { cat, ...c };
        if (
          !melhor ||
          atual.nivel > melhor.nivel ||
          (atual.nivel === melhor.nivel && atual.tamanho > melhor.tamanho) ||
          (atual.nivel === melhor.nivel && atual.tamanho === melhor.tamanho && desempate(cat) < desempate(melhor.cat))
        )
          melhor = atual;
      }
    }
  }
  return melhor?.cat ?? null;
}

type Tabela = DadosJson["tabelas"][number];

/** Um veículo real da lista que cai, pelo oráculo, na categoria pedida (para varrer as faixas). */
function veiculoDaCategoria(tabela: Tabela, cat: string) {
  const tipo = dados.categorias.find((c) => c.id === cat)!.tipo_veiculo;
  const lista = dados.listas_de_veiculos[tabela.lista_de_veiculos] as Record<
    string,
    { marca: string; ano_minimo: number | null; versoes: string[] }[]
  >;
  for (const entrada of lista[cat] ?? []) {
    for (const versao of entrada.versoes) {
      if (categoriaEsperada(tabela.lista_de_veiculos, tipo, entrada.marca, versao) === cat) {
        return { tipo, marca: entrada.marca, modelo: versao, ano_modelo: entrada.ano_minimo ?? 2024 };
      }
    }
  }
  throw new Error(`nenhum veículo de ${cat} na lista ${tabela.lista_de_veiculos}`);
}

const ufDa = (regional: string) => dados.regionais.find((r) => r.id === regional)!.ufs[0];

/** O que o playbook diz que sai para um valor dentro de uma faixa (R12 a R25). */
function esperadoNaFaixa(tabela: Tabela, cat: string, valor: number, cupom: number | null, data: string) {
  const faixa = tabela.faixas.find(
    (f) => f.categoria === cat && f.fipe_de_centavos <= valor && valor <= f.fipe_ate_centavos,
  )!;
  const adesao = faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;
  const participacao =
    faixa.participacao.tipo === "fixa" ? faixa.participacao.centavos : metadeParaCima(valor * faixa.participacao.bps, 10000);
  const planos = dados.planos
    .filter((p) => faixa.mensalidades[p.id] != null && p.regionais.includes(tabela.regional))
    .sort((a, b) => a.ordem - b.ordem)
    .map((p) => {
      const tabelaMes = faixa.mensalidades[p.id];
      return {
        plano: p.id,
        mensalidade_original_centavos: tabelaMes,
        mensalidade_final_centavos: cupom ? metadeParaCima(tabelaMes * (100 - cupom), 100) : tabelaMes,
        adesao_original_centavos: adesao,
        adesao_final_centavos: adesao,
        qtd_servicos: p.composicao[tabela.regional]?.servicos.length ?? 0,
      };
    });
  return {
    status: "ok",
    tabela: tabela.id,
    categoria: cat,
    faixa: [faixa.fipe_de_centavos, faixa.fipe_ate_centavos],
    participacao: { tipo: faixa.participacao.tipo, valor_centavos: participacao },
    cobra_rastreador: faixa.cobra_rastreador,
    adesao_original_centavos: adesao,
    adesao_final_centavos: adesao,
    valida_ate: somarDias(data, 7),
    planos,
  };
}

// ---------------------------------------------------------------------------

const CATEGORIAS_COM_FAIXA = (t: Tabela) => [...new Set(t.faixas.map((f) => f.categoria))];

describe("varredura de todas as faixas de todas as tabelas (R4, R10 a R17, R22, R25)", () => {
  const casos = dados.tabelas.flatMap((tabela) =>
    CATEGORIAS_COM_FAIXA(tabela).map((cat) => [`${tabela.id} · ${cat}`, tabela, cat] as const),
  );

  it.each(casos)("%s: pontas e meio de cada faixa, com e sem cupom", async (_nome, tabela, cat) => {
    const veiculo = veiculoDaCategoria(tabela, cat);
    const faixas = tabela.faixas.filter((f) => f.categoria === cat);
    // As duas pontas da vigência (R4): o primeiro dia e, se houver, o último.
    const datas = [tabela.vigente_de, ...(tabela.vigente_ate ? [tabela.vigente_ate] : [])];
    const falhas: string[] = [];

    for (const data of datas) {
      for (const f of faixas) {
        // Pontas da faixa e um valor quebrado no meio (força o arredondamento da participação).
        const meio = f.fipe_de_centavos + Math.floor((f.fipe_ate_centavos - f.fipe_de_centavos) / 2) + 37;
        const valores = [f.fipe_de_centavos, f.fipe_ate_centavos, Math.min(meio, f.fipe_ate_centavos)];
        for (const valor of valores) {
          for (const cupom of [null, 5, 10, 15]) {
            const entrada: EntradaCotacao = {
              data,
              base: "ligados-internos",
              uf: ufDa(tabela.regional),
              ...veiculo,
              valor_fipe_centavos: valor,
              cupom_pct: cupom,
            };
            const r = await cotar(entrada, fonte);
            const esperado = esperadoNaFaixa(tabela, cat, valor, cupom, data);
            try {
              expect(r).toMatchObject(esperado);
            } catch {
              falhas.push(`${data} valor=${valor} cupom=${cupom}`);
            }
          }
        }
      }
    }
    expect(falhas).toEqual([]);
  });

  it.each(casos)("%s: um centavo acima do teto fica fora, informando o teto (R11)", async (_nome, tabela, cat) => {
    const veiculo = veiculoDaCategoria(tabela, cat);
    const teto = Math.max(...tabela.faixas.filter((f) => f.categoria === cat).map((f) => f.fipe_ate_centavos));
    const base = { data: tabela.vigente_de, base: "ligados-internos", uf: ufDa(tabela.regional), ...veiculo };

    expect(await cotar({ ...base, valor_fipe_centavos: teto }, fonte)).toMatchObject({ status: "ok" });
    expect(await cotar({ ...base, valor_fipe_centavos: teto + 1 }, fonte)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "acima_do_teto",
      categoria: cat,
      teto_centavos: teto,
      valida_ate: somarDias(tabela.vigente_de, 7),
    });
  });
});

describe("varredura de todos os veículos das listas (R5 a R8)", () => {
  const listas = Object.keys(dados.listas_de_veiculos);

  it.each(listas)("%s: toda versão cai na categoria que o playbook manda", async (listaId) => {
    const tabela = dados.tabelas.find((t) => t.lista_de_veiculos === listaId)!;
    const lista = dados.listas_de_veiculos[listaId] as Record<string, { marca: string; versoes: string[]; familias: string[] }[]>;
    const falhas: string[] = [];

    for (const [cat, marcas] of Object.entries(lista)) {
      const tipo = dados.categorias.find((c) => c.id === cat)!.tipo_veiculo;
      for (const entrada of marcas) {
        // Cada versão como está e cada família seguida de um complemento qualquer.
        const modelos = [...entrada.versoes, ...entrada.familias.map((f) => `${f} 1.0 Teste Flex`)];
        for (const modelo of modelos) {
          const esperada = categoriaEsperada(listaId, tipo, entrada.marca, modelo);
          const r = await cotar(
            {
              data: tabela.vigente_de,
              base: "ligados-internos",
              uf: ufDa(tabela.regional),
              tipo,
              marca: entrada.marca,
              modelo,
              ano_modelo: null,
              valor_fipe_centavos: 1000000,
            },
            fonte,
          );
          const obtida = r.status === "erro" ? `erro:${r.codigo}` : r.categoria;
          if (obtida !== esperada) falhas.push(`${cat} · ${entrada.marca} · ${modelo}: veio ${obtida}, esperado ${esperada}`);
        }
      }
    }
    expect(falhas.slice(0, 10)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Bordas pontuais, com dados reais

const SP: EntradaCotacao = {
  data: "2026-12-14",
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro",
  marca: "Hyundai",
  modelo: "Creta Attitude 1.6 16V Flex Aut.",
  ano_modelo: 2018,
  valor_fipe_centavos: 7782900,
};

describe("bordas de entrada", () => {
  it("R7: marca e modelo escritos de outro jeito (caixa, acento, pontuação) acham o mesmo veículo", async () => {
    const original = (await cotar(SP, fonte)) as ResultadoOk;
    const bagunçado = (await cotar(
      { ...SP, marca: "  hyundaí ", modelo: "creta-attitude 1.6/16v flex (aut)" },
      fonte,
    )) as ResultadoOk;
    expect(bagunçado.status).toBe("ok");
    expect(bagunçado.categoria).toBe(original.categoria);
    expect(bagunçado.planos.map((p) => p.mensalidade_final_centavos)).toEqual(
      original.planos.map((p) => p.mensalidade_final_centavos),
    );
  });

  it("R1: UF com espaços em volta também vale", async () => {
    expect(await cotar({ ...SP, uf: " sp " }, fonte)).toMatchObject({ status: "ok", regional: "sudeste" });
  });

  it("R1: cada UF cai na sua regional", async () => {
    for (const regional of dados.regionais) {
      for (const uf of regional.ufs) {
        expect(await cotar({ ...SP, uf: uf.toLowerCase() }, fonte)).toMatchObject({ regional: regional.id });
      }
    }
  });

  it("R4: dia antes da primeira tabela de uma regional não tem tabela", async () => {
    expect(await cotar({ ...SP, uf: "PR", data: "2026-09-29" }, fonte)).toMatchObject({
      status: "erro",
      codigo: "sem_tabela_vigente",
    });
    expect(await cotar({ ...SP, data: "2026-09-17" }, fonte)).toMatchObject({
      status: "erro",
      codigo: "sem_tabela_vigente",
    });
  });

  it("R9: ano igual ao mínimo cota; um ano antes fica fora, dizendo desde quando cobre", async () => {
    const lista = dados.listas_de_veiculos["sudeste-2026-09-30"] as Record<
      string,
      { marca: string; ano_minimo: number | null; versoes: string[]; familias: string[] }[]
    >;
    const comAno = lista.carro.find((m) => m.ano_minimo && (m.versoes.length || m.familias.length))!;
    const modelo = comAno.versoes[0] ?? `${comAno.familias[0]} 1.0`;
    const base = { ...SP, marca: comAno.marca, modelo, valor_fipe_centavos: 2000000 };

    expect(await cotar({ ...base, ano_modelo: comAno.ano_minimo }, fonte)).toMatchObject({ status: "ok" });
    expect(await cotar({ ...base, ano_modelo: comAno.ano_minimo! - 1 }, fonte)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "ano_nao_coberto",
      cobre_desde: comAno.ano_minimo,
    });
  });

  it("R10: veículo de van fica fora da tabela, sem faixa", async () => {
    const lista = dados.listas_de_veiculos["sudeste-2026-09-30"] as Record<string, { marca: string; versoes: string[] }[]>;
    const van = lista.van.find((m) => m.versoes.length)!;
    const r = await cotar({ ...SP, marca: van.marca, modelo: van.versoes[0], ano_modelo: null }, fonte);
    expect(r).toMatchObject({ status: "fora_da_tabela", motivo: "sem_faixa", categoria: "van" });
  });

  it("R5: moto cotada como carro não é encontrada, e carro cotado como moto também não", async () => {
    const lista = dados.listas_de_veiculos["sudeste-2026-09-30"] as Record<string, { marca: string; versoes: string[] }[]>;
    const moto = lista.moto.find((m) => m.versoes.length)!;
    const comoCarro = await cotar({ ...SP, marca: moto.marca, modelo: moto.versoes[0] }, fonte);
    // Só não pode cair em moto: ou não acha, ou acha numa categoria de carro com o mesmo nome.
    expect(comoCarro.status === "erro" ? null : comoCarro.categoria).not.toBe("moto");

    const comoMoto = await cotar({ ...SP, tipo: "moto" }, fonte);
    expect(comoMoto).toMatchObject({ status: "fora_da_tabela", motivo: "nao_coberto" });
  });

  it("R12: moto mostra só o plano de moto", async () => {
    const lista = dados.listas_de_veiculos["sudeste-2026-09-30"] as Record<string, { marca: string; versoes: string[] }[]>;
    const moto = lista.moto.find((m) => m.versoes.length)!;
    const r = (await cotar(
      { ...SP, tipo: "moto", marca: moto.marca, modelo: moto.versoes[0], ano_modelo: null, valor_fipe_centavos: 3000000 },
      fonte,
    )) as ResultadoOk;
    expect(r.planos.map((p) => p.plano)).toEqual(["motocicleta"]);
  });

  it("R13: plano escolhido válido fica marcado e só ele", async () => {
    const r = (await cotar({ ...SP, plano: "essencial" }, fonte)) as ResultadoOk;
    expect(r.plano_escolhido).toBe("essencial");
    expect(r.planos.map((p) => [p.plano, p.selecionado])).toEqual([
      ["essencial", true],
      ["principal", false],
    ]);
  });
});

describe("bordas de adicionais, cupom e adesão", () => {
  it("R20: os adicionais de um plano não mexem no outro, nem na mensalidade de tabela, nem na adesão", async () => {
    const sem = (await cotar(SP, fonte)) as ResultadoOk;
    const com = (await cotar({ ...SP, adicionais: { principal: ["vidros_75", "carro_reserva_mais_30_dias"] } }, fonte)) as ResultadoOk;
    const [essSem, priSem] = sem.planos;
    const [essCom, priCom] = com.planos;

    expect(essCom.mensalidade_final_centavos).toBe(essSem.mensalidade_final_centavos);
    expect(essCom.adicionais_marcados).toEqual([]);
    expect(priCom.mensalidade_original_centavos).toBe(priSem.mensalidade_original_centavos);
    expect(priCom.adicionais_centavos).toBe(6000 + 9000);
    expect(priCom.mensalidade_final_centavos).toBe(priSem.mensalidade_final_centavos + 15000);
    expect(priCom.adesao_final_centavos).toBe(priSem.adesao_final_centavos);
  });

  it("R20: adicional de preço zero pode ser marcado e não muda o valor", async () => {
    const r = (await cotar({ ...SP, adicionais: { essencial: ["uso_em_aplicativo"] } }, fonte)) as ResultadoOk;
    expect(r.planos[0].adicionais_marcados).toEqual(["uso_em_aplicativo"]);
    expect(r.planos[0].mensalidade_final_centavos).toBe(r.planos[0].mensalidade_original_centavos);
  });

  it("R19: adicionais para um plano que não apareceu são ignorados, sem erro", async () => {
    const r = await cotar({ ...SP, adicionais: { motocicleta: ["vidros_75"] } }, fonte);
    expect(r.status).toBe("ok");
  });

  it("R19: adicional fora da composição daquele plano é ignorado", async () => {
    const lista = dados.listas_de_veiculos["sudeste-2026-09-30"] as Record<string, { marca: string; versoes: string[] }[]>;
    const moto = lista.moto.find((m) => m.versoes.length)!;
    const r = (await cotar(
      {
        ...SP,
        tipo: "moto",
        marca: moto.marca,
        modelo: moto.versoes[0],
        ano_modelo: null,
        valor_fipe_centavos: 3000000,
        adicionais: { motocicleta: ["uso_em_aplicativo"] },
      },
      fonte,
    )) as ResultadoOk;
    expect(r.planos[0].adicionais_marcados).toEqual([]);
    expect(r.planos[0].adicionais_oferecidos.map((a) => a.id)).not.toContain("uso_em_aplicativo");
  });

  it("R21: adicionais que se excluem em planos diferentes não conflitam", async () => {
    const d = structuredClone(dados);
    d.adicionais.find((a) => a.id === "carro_reserva_mais_15_dias")!.conflita_com = ["carro_reserva_mais_30_dias"];
    const r = await cotar(
      { ...SP, adicionais: { essencial: ["carro_reserva_mais_15_dias"], principal: ["carro_reserva_mais_30_dias"] } },
      criarFonteJson(d),
    );
    expect(r.status).toBe("ok");
  });

  it("R21: o conflito vale nos dois sentidos, mesmo cadastrado só de um lado", async () => {
    const d = structuredClone(dados);
    d.adicionais.find((a) => a.id === "carro_reserva_mais_30_dias")!.conflita_com = ["carro_reserva_mais_15_dias"];
    const r = await cotar(
      { ...SP, adicionais: { essencial: ["carro_reserva_mais_15_dias", "carro_reserva_mais_30_dias"] } },
      criarFonteJson(d),
    );
    expect(r).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("R22: cupom de 5 e de 15 arredondam meio centavo pra cima em cada plano", async () => {
    for (const cupom of [5, 15]) {
      const r = (await cotar({ ...SP, cupom_pct: cupom, adicionais: { principal: ["vidros_75"] } }, fonte)) as ResultadoOk;
      for (const p of r.planos) {
        const bruto = p.mensalidade_original_centavos + p.adicionais_centavos;
        expect(p.mensalidade_final_centavos).toBe(metadeParaCima(bruto * (100 - cupom), 100));
        expect(p.cupom_pct).toBe(cupom);
      }
    }
  });

  it("R22: cupom não mexe na participação nem na adesão", async () => {
    const sem = (await cotar(SP, fonte)) as ResultadoOk;
    const com = (await cotar({ ...SP, cupom_pct: 15 }, fonte)) as ResultadoOk;
    expect(com.participacao).toEqual(sem.participacao);
    expect(com.adesao_final_centavos).toBe(sem.adesao_final_centavos);
  });

  it("R23: adesão combinada não muda a mensalidade e a original continua a de tabela", async () => {
    const r = (await cotar({ ...SP, plano: "essencial", adesoes: { essencial: 9999 } }, fonte)) as ResultadoOk;
    const sem = (await cotar(SP, fonte)) as ResultadoOk;
    expect(r.planos[0]).toMatchObject({ adesao_original_centavos: 24999, adesao_final_centavos: 9999 });
    expect(r.planos[0].mensalidade_final_centavos).toBe(sem.planos[0].mensalidade_final_centavos);
    expect(r.planos[1].adesao_final_centavos).toBe(24999);
    expect(r).toMatchObject({ adesao_original_centavos: 24999, adesao_final_centavos: 9999 });
  });

  it("R25: validade atravessa o fim de fevereiro e o fim do ano", async () => {
    // As tabelas não têm fim, então datas futuras ainda cotam.
    expect(await cotar({ ...SP, data: "2027-02-25" }, fonte)).toMatchObject({ valida_ate: "2027-03-04" });
    expect(await cotar({ ...SP, data: "2028-02-25" }, fonte)).toMatchObject({ valida_ate: "2028-03-03" });
    expect(await cotar({ ...SP, data: "2026-12-31" }, fonte)).toMatchObject({ valida_ate: "2027-01-07" });
  });

  it("fora da tabela também tem validade (R25) e não traz planos", async () => {
    const r = await cotar({ ...SP, valor_fipe_centavos: 999999999 }, fonte);
    expect(r).toMatchObject({ status: "fora_da_tabela", valida_ate: "2026-12-21" });
    expect("planos" in r).toBe(false);
  });
});
