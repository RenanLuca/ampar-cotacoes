// Dinheiro é sempre inteiro, em centavos. Divisão só por aqui.

/**
 * Divide `numerador` por `denominador` arredondando meio centavo pra cima (R17).
 * Ex.: 180610500 / 100000 = 1806,105 → 1806,11 (180611 centavos).
 * Trabalha só com inteiros não negativos.
 */
export function dividirArredondando(numerador: number, denominador: number): number {
  if (!Number.isSafeInteger(numerador) || !Number.isSafeInteger(denominador) || denominador <= 0) {
    throw new Error("dividirArredondando espera inteiros seguros e denominador positivo");
  }
  if (numerador < 0) throw new Error("dividirArredondando espera numerador não negativo");
  return Math.floor((2 * numerador + denominador) / (2 * denominador));
}

/** R15: participação percentual. `bps` são centésimos de por cento (700 = 7%). */
export function percentualDaFipe(valorFipeCentavos: number, bps: number): number {
  return dividirArredondando(valorFipeCentavos * bps, 10_000);
}

/** R22: aplica o cupom (5, 10 ou 15) sobre a mensalidade já com adicionais. */
export function aplicarCupom(centavos: number, cupomPct: number | null): number {
  if (!cupomPct) return centavos;
  return dividirArredondando(centavos * (100 - cupomPct), 100);
}

const formatoBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 24999 → "R$ 249,99" */
export function formatarCentavos(centavos: number): string {
  return formatoBRL.format(centavos / 100).replace(/ /g, " ");
}

/** "R$ 1.234,56", "1234,56" ou "1234.56" → 123456. Devolve null se não for um valor válido. */
export function lerValorEmCentavos(texto: string): number | null {
  const limpo = texto.replace(/[^\d,.-]/g, "").trim();
  if (!limpo) return null;
  let normalizado = limpo;
  if (limpo.includes(",")) {
    normalizado = limpo.replace(/\./g, "").replace(",", ".");
  } else if ((limpo.match(/\./g) ?? []).length > 1 || /\.\d{3}$/.test(limpo)) {
    normalizado = limpo.replace(/\./g, "");
  }
  const valor = Number(normalizado);
  if (!Number.isFinite(valor) || valor < 0) return null;
  return Math.round(valor * 100);
}
