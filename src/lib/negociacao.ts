import "server-only";

import { notFound } from "next/navigation";

import { criarClienteServidor } from "@/lib/supabase/server";

import type { Etapa } from "./dominio";

export type Negociacao = {
  id: string;
  numero: number;
  etapa: Etapa;
  motivo_perda: string | null;
  cliente_nome: string;
  cliente_celular: string;
  cliente_email: string | null;
  veiculo_placa: string | null;
  veiculo_tipo: "carro" | "moto" | "caminhao";
  veiculo_marca: string;
  veiculo_modelo: string;
  veiculo_ano: number | null;
  valor_fipe_centavos: number;
  fipe_codigo: string | null;
  uf: string | null;
  base_id: string;
  vendedor_id: string;
  criado_em: string;
  atualizado_em: string;
  bases: { nome: string } | null;
  vendedor: { nome: string; whatsapp: string | null } | null;
};

/** Carrega a negociação respeitando o RLS (vendedor só vê as suas). */
export async function carregarNegociacao(id: string): Promise<Negociacao> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from("negociacoes")
    .select("*, bases(nome), vendedor:profiles!negociacoes_vendedor_id_fkey(nome, whatsapp)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  return { ...data, valor_fipe_centavos: Number(data.valor_fipe_centavos) } as Negociacao;
}
