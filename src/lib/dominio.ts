// Vocabulário do domínio compartilhado entre telas.

export const ETAPAS = [
  { id: "novo_lead", nome: "Novo lead", cor: "bg-slate-100 text-slate-700 ring-slate-200", ponto: "bg-slate-400" },
  { id: "cotacao", nome: "Cotação", cor: "bg-sky-50 text-sky-800 ring-sky-200", ponto: "bg-sky-500" },
  { id: "em_negociacao", nome: "Em negociação", cor: "bg-amber-50 text-amber-800 ring-amber-200", ponto: "bg-amber-500" },
  { id: "venda", nome: "Venda", cor: "bg-emerald-50 text-emerald-800 ring-emerald-200", ponto: "bg-emerald-500" },
  { id: "perdida", nome: "Perdida", cor: "bg-rose-50 text-rose-800 ring-rose-200", ponto: "bg-rose-500" },
] as const;

export type Etapa = (typeof ETAPAS)[number]["id"];

export const ETAPA_POR_ID = Object.fromEntries(ETAPAS.map((e) => [e.id, e])) as Record<
  Etapa,
  (typeof ETAPAS)[number]
>;

export const TIPOS_VEICULO = [
  { id: "carro", nome: "Carro", fipe: "cars" },
  { id: "moto", nome: "Moto", fipe: "motorcycles" },
  { id: "caminhao", nome: "Caminhão", fipe: "trucks" },
] as const;

export const UFS = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"], ["BA", "Bahia"],
  ["CE", "Ceará"], ["DF", "Distrito Federal"], ["ES", "Espírito Santo"], ["GO", "Goiás"],
  ["MA", "Maranhão"], ["MT", "Mato Grosso"], ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"],
  ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"], ["PE", "Pernambuco"], ["PI", "Piauí"],
  ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"], ["RS", "Rio Grande do Sul"],
  ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"], ["SP", "São Paulo"],
  ["SE", "Sergipe"], ["TO", "Tocantins"],
] as const;

export const NOME_UF = Object.fromEntries(UFS) as Record<string, string>;

export const MOTIVOS_FORA: Record<string, string> = {
  nao_coberto: "Sem plano para esse veículo",
  ano_nao_coberto: "Ano não coberto",
  sem_faixa: "Sem faixa de preço",
  acima_do_teto: "Acima do teto",
};

export const MOTIVOS_PERDA = [
  "Preço alto",
  "Fechou com concorrente",
  "Desistiu da proteção",
  "Veículo fora da tabela",
  "Sem retorno do cliente",
  "Outro",
];

/** "11987654321" → "(11) 98765-4321" */
export function formatarCelular(valor: string | null | undefined): string {
  const d = (valor ?? "").replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor ?? "";
}

/** Link do WhatsApp com DDI 55 e mensagem pronta. */
export function linkWhatsApp(celular: string | null | undefined, mensagem?: string): string | null {
  let d = (celular ?? "").replace(/\D/g, "");
  if (!d) return null;
  if (d.length <= 11) d = `55${d}`;
  const texto = mensagem ? `?text=${encodeURIComponent(mensagem)}` : "";
  return `https://wa.me/${d}${texto}`;
}

/** "abc1d23" → "ABC1D23" (Mercosul ou antiga). */
export function formatarPlaca(placa: string | null | undefined): string {
  const p = (placa ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^[A-Z]{3}\d{4}$/.test(p)) return `${p.slice(0, 3)}-${p.slice(3)}`;
  return p;
}

export function formatarNumero(numero: number | string, digitos = 6): string {
  return String(numero).padStart(digitos, "0");
}

/** Tipos de serviço usados nas composições dos planos (os mesmos do dados.json). */
export const TIPOS_SERVICO = [
  { id: "assistencia", nome: "Assistência" },
  { id: "beneficio", nome: "Benefício" },
] as const;
export type TipoServico = (typeof TIPOS_SERVICO)[number]["id"];
export const NOME_TIPO_SERVICO: Record<string, string> = Object.fromEntries(TIPOS_SERVICO.map((t) => [t.id, t.nome]));
