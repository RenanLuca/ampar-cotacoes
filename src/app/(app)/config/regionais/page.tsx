import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { criarClienteServidor } from "@/lib/supabase/server";

import { EditorRegionais } from "./editor";

export const metadata: Metadata = { title: "Regionais" };

export default async function RegionaisPage() {
  const supabase = await criarClienteServidor();
  const [{ data: regionais }, { data: ufs }, { data: tabelas }, { data: bases }] = await Promise.all([
    supabase.from("regionais").select("id, nome").order("nome"),
    supabase.from("regional_ufs").select("uf, regional_id").order("uf"),
    supabase.from("tabelas").select("regional_id"),
    supabase.from("base_regionais").select("regional_id"),
  ]);

  const lista = (regionais ?? []).map((r) => ({
    ...r,
    ufs: (ufs ?? []).filter((u) => u.regional_id === r.id).map((u) => u.uf),
    tabelas: (tabelas ?? []).filter((t) => t.regional_id === r.id).length,
    bases: (bases ?? []).filter((b) => b.regional_id === r.id).length,
  }));

  return (
    <Pagina titulo="Regionais" descricao="Os estados de cada regional. A regional define a tabela de preços usada na cotação.">
      <EditorRegionais regionais={lista} />
    </Pagina>
  );
}
