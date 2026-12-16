import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { criarClienteServidor } from "@/lib/supabase/server";

import { EditorServicos } from "./editor";

export const metadata: Metadata = { title: "Serviços" };

export default async function ServicosPage() {
  const supabase = await criarClienteServidor();
  const [{ data: servicos }, { data: uso }] = await Promise.all([
    supabase.from("servicos").select("id, nome, tipo").order("nome"),
    supabase.from("plano_servicos").select("servico_id"),
  ]);
  const lista = (servicos ?? []).map((s) => ({ ...s, planos: (uso ?? []).filter((u) => u.servico_id === s.id).length }));
  return (
    <Pagina titulo="Serviços" descricao="Coberturas e assistências que compõem os planos.">
      <EditorServicos servicos={lista} />
    </Pagina>
  );
}
