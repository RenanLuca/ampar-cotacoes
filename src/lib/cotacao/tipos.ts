// Tipos do motor de cotação. Os nomes seguem o dados.json e o playbook.md.

export type TipoVeiculo = "carro" | "moto" | "caminhao";

export type Regional = { id: string; nome: string; ufs: string[] };

export type Base = { id: string; nome: string; publico: string; regionais: string[] };

export type Categoria = {
  id: string;
  nome: string;
  tipo_veiculo: TipoVeiculo;
  desempate: number;
};

export type Servico = { id: string; nome: string; tipo: string };

export type Adicional = {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
};

export type ComposicaoPlano = {
  servicos: { servico: string; detalhe?: string | null }[];
  adicionais: { adicional: string; preco_centavos: number }[];
};

export type Plano = {
  id: string;
  nome: string;
  descricao: string;
  tipo_veiculo: TipoVeiculo;
  ordem: number;
  regionais: string[];
  composicao: Record<string, ComposicaoPlano>;
};

export type Participacao =
  | { tipo: "fixa"; centavos: number }
  | { tipo: "percentual"; bps: number };

export type Faixa = {
  categoria: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao: Participacao;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
};

export type Tabela = {
  id: string;
  regional: string;
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_de_veiculos: string;
  faixas: Faixa[];
};

/** Uma marca dentro de uma categoria de uma lista de veículos. */
export type MarcaNaLista = {
  categoria: string;
  marca: string;
  ano_minimo: number | null;
  familias: string[];
  versoes: string[];
};

/** Tudo o que o motor precisa, menos a lista de veículos (que é grande e vem por marca). */
export type Catalogo = {
  regionais: Regional[];
  bases: Base[];
  categorias: Categoria[];
  servicos: Servico[];
  adicionais: Adicional[];
  planos: Plano[];
  tabelas: Tabela[];
};

/**
 * De onde o motor lê os dados. A fonte JSON serve aos testes; a fonte Supabase, à produção.
 * `marcaNaLista` devolve as entradas da marca (já normalizada) em todas as categorias da lista.
 */
export type FonteDados = {
  catalogo(): Promise<Catalogo>;
  marcaNaLista(listaId: string, marcaNormalizada: string): Promise<MarcaNaLista[]>;
};

// ---------------------------------------------------------------------------
// Entrada e resultado

export type EntradaCotacao = {
  data: string;
  base: string;
  uf?: string | null;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo?: number | null;
  valor_fipe_centavos: number;
  plano?: string | null;
  adicionais?: Record<string, string[]> | null;
  adesoes?: Record<string, number> | null;
  cupom_pct?: number | null;
};

export type CodigoErro =
  | "entrada_invalida"
  | "base_inexistente"
  | "uf_sem_regional"
  | "uf_obrigatoria"
  | "regional_fora_da_base"
  | "sem_tabela_vigente"
  | "sem_plano_na_faixa"
  | "plano_indisponivel"
  | "adicionais_conflitantes";

export type MotivoForaDaTabela = "nao_coberto" | "ano_nao_coberto" | "sem_faixa" | "acima_do_teto";

export type ResultadoErro = {
  status: "erro";
  codigo: CodigoErro;
  mensagem: string;
};

export type ResultadoForaDaTabela = {
  status: "fora_da_tabela";
  regional: string;
  regional_nome: string;
  tabela: string;
  tabela_nome: string;
  categoria: string | null;
  categoria_nome: string | null;
  motivo: MotivoForaDaTabela;
  mensagem: string;
  teto_centavos: number | null;
  cobre_desde: number | null;
  valida_ate: string;
};

export type ServicoCotado = { id: string; nome: string; detalhe: string | null; texto: string };

export type AdicionalCotado = {
  id: string;
  nome: string;
  preco_centavos: number;
  marcado: boolean;
};

export type PlanoCotado = {
  plano: string;
  nome: string;
  descricao: string;
  selecionado: boolean;
  servicos: ServicoCotado[];
  qtd_servicos: number;
  adicionais_oferecidos: AdicionalCotado[];
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  cupom_pct: number | null;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
};

export type ResultadoOk = {
  status: "ok";
  regional: string;
  regional_nome: string;
  tabela: string;
  tabela_nome: string;
  categoria: string;
  categoria_nome: string;
  faixa: [number, number];
  participacao: {
    tipo: "fixa" | "percentual";
    bps: number | null;
    valor_centavos: number;
  };
  cobra_rastreador: boolean;
  plano_escolhido: string | null;
  cupom_pct: number | null;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  planos: PlanoCotado[];
  valida_ate: string;
};

export type ResultadoCotacao = ResultadoErro | ResultadoForaDaTabela | ResultadoOk;
