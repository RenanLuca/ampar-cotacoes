import { formatDistanceToNow, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

/** "2026-12-21" → "21/12/2026" (sem fuso: a data é do dia, não do instante). */
export function formatarData(data: string | null | undefined): string {
  if (!data) return "";
  const [a, m, d] = data.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

const DATA_HORA_SP = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Instante → "16/12/2026 às 15:33", sempre no horário de São Paulo (o servidor roda em UTC). */
export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return "";
  const p = Object.fromEntries(DATA_HORA_SP.formatToParts(parseISO(iso)).map((x) => [x.type, x.value]));
  return `${p.day}/${p.month}/${p.year} às ${p.hour}:${p.minute}`;
}

export function tempoAtras(iso: string | null | undefined): string {
  if (!iso) return "";
  // O relógio do banco pode estar uns segundos à frente: nunca mostra "em 1 minuto" pro passado.
  const data = new Date(Math.min(parseISO(iso).getTime(), Date.now()));
  return formatDistanceToNow(data, { addSuffix: true, locale: ptBR });
}

/** Data de hoje no fuso de São Paulo, em AAAA-MM-DD. */
export function hojeSP(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Instante (ISO) de N dias atrás, para filtros de período. */
export function instanteHaDias(dias: number): string {
  return new Date(Date.now() - dias * 86_400_000).toISOString();
}
