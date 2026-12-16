import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { tabelaVigente } from "@/lib/cotacao/motor";
import { hojeSP } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/server";

import { ListaTabelas } from "./lista";

export const metadata: Metadata = { title: "Tabelas de preços" };

export default async function TabelasPage() {
  const supabase = await criarClienteServidor();
  const hoje = hojeSP();
  const [{ data: tabelas }, { data: regionais }, { data: listas }, { data: faixas }] = await Promise.all([
    supabase
      .from("tabelas")
      .select("id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_id")
      .order("vigente_de", { ascending: false }),
    supabase.from("regionais").select("id, nome").order("nome"),
    supabase.from("listas_veiculos").select("id").order("id"),
    supabase.from("faixas").select("tabela_id"),
  ]);

  const paraMotor = (tabelas ?? []).map((t) => ({
    id: t.id,
    regional: t.regional_id,
    nome: t.nome,
    vigente_de: t.vigente_de,
    vigente_ate: t.vigente_ate,
    adesao_padrao_centavos: t.adesao_padrao_centavos,
    lista_de_veiculos: t.lista_id,
    faixas: [],
  }));
  const vigentes = new Set((regionais ?? []).map((r) => tabelaVigente(paraMotor, r.id, hoje)?.id));

  const lista = (tabelas ?? []).map((t) => ({
    ...t,
    faixas: (faixas ?? []).filter((f) => f.tabela_id === t.id).length,
    vigenteHoje: vigentes.has(t.id),
  }));

  return (
    <Pagina
      titulo="Tabelas de preços"
      descricao="Vigência e faixas de cada regional. Para mudar preços a partir de uma data, crie uma nova tabela copiando a atual."
    >
      <ListaTabelas tabelas={lista} regionais={regionais ?? []} listas={(listas ?? []).map((l) => l.id)} hoje={hoje} />
    </Pagina>
  );
}
