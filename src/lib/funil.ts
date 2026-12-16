import "server-only";

import { criarClienteServidor } from "@/lib/supabase/server";

import type { Etapa } from "./dominio";

export type CartaoFunil = {
  id: string;
  numero: number;
  etapa: Etapa;
  cliente_nome: string;
  veiculo: string;
  valor_fipe_centavos: number;
  atualizado_em: string;
  vendedor: string | null;
  ultima: {
    numero: number;
    status: "ok" | "fora_da_tabela";
    plano: string | null;
    mensalidade_centavos: number | null;
    vista: boolean;
  } | null;
};

/** Negociações visíveis para o usuário (o RLS filtra), com a última cotação de cada uma. */
export async function lerFunil(): Promise<CartaoFunil[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("negociacoes")
    .select(
      "id, numero, etapa, cliente_nome, veiculo_marca, veiculo_modelo, veiculo_ano, valor_fipe_centavos, atualizado_em, vendedor:profiles!negociacoes_vendedor_id_fkey(nome), cotacoes(numero, status, plano_escolhido, mensalidade_escolhida_centavos, vista_em, criado_em)",
    )
    .order("atualizado_em", { ascending: false })
    .order("criado_em", { referencedTable: "cotacoes", ascending: false })
    .limit(1, { referencedTable: "cotacoes" })
    .limit(500);
  if (error) throw new Error(error.message);

  return (data ?? []).map((n) => {
    const c = (n.cotacoes as unknown as Array<{
      numero: number;
      status: "ok" | "fora_da_tabela";
      plano_escolhido: string | null;
      mensalidade_escolhida_centavos: number | null;
      vista_em: string | null;
    }>)[0];
    return {
      id: n.id,
      numero: Number(n.numero),
      etapa: n.etapa as Etapa,
      cliente_nome: n.cliente_nome,
      veiculo: `${n.veiculo_marca} ${n.veiculo_modelo}${n.veiculo_ano ? ` ${n.veiculo_ano}` : ""}`,
      valor_fipe_centavos: Number(n.valor_fipe_centavos),
      atualizado_em: n.atualizado_em,
      vendedor: (n.vendedor as unknown as { nome: string } | null)?.nome ?? null,
      ultima: c
        ? {
            numero: Number(c.numero),
            status: c.status,
            plano: c.plano_escolhido,
            mensalidade_centavos: c.mensalidade_escolhida_centavos,
            vista: Boolean(c.vista_em),
          }
        : null,
    };
  });
}
