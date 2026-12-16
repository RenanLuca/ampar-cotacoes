import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { criarClienteServidor } from "@/lib/supabase/server";

import { EditorBases } from "./editor";

export const metadata: Metadata = { title: "Bases" };

export default async function BasesPage() {
  const supabase = await criarClienteServidor();
  const [{ data: bases }, { data: vinculos }, { data: regionais }, { data: perfis }] = await Promise.all([
    supabase.from("bases").select("id, nome, publico").order("nome"),
    supabase.from("base_regionais").select("base_id, regional_id"),
    supabase.from("regionais").select("id, nome").order("nome"),
    supabase.from("profiles").select("base_id"),
  ]);
  const lista = (bases ?? []).map((b) => ({
    ...b,
    publico: b.publico as "interno" | "externo",
    regionais: (vinculos ?? []).filter((v) => v.base_id === b.id).map((v) => v.regional_id),
    usuarios: (perfis ?? []).filter((p) => p.base_id === b.id).length,
  }));
  return (
    <Pagina titulo="Bases" descricao="As equipes de vendas e as regionais em que cada uma pode cotar.">
      <EditorBases bases={lista} regionais={regionais ?? []} />
    </Pagina>
  );
}
