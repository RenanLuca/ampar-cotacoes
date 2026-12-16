/** Períodos dos números do Início, em dias. O primeiro é o padrão. */
export const PERIODOS = [7, 15, 30] as const;
export type Periodo = (typeof PERIODOS)[number];

export function lerPeriodo(valor: unknown): Periodo {
  const n = Number(valor);
  return (PERIODOS as readonly number[]).includes(n) ? (n as Periodo) : PERIODOS[0];
}
