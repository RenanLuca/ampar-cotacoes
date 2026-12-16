import { ArrowLeftIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Pagina } from "@/components/app/pagina";
import { Button } from "@/components/ui/button";
import { criarClienteServidor } from "@/lib/supabase/server";

import { EditorPlano } from "./editor";

export const metadata: Metadata = { title: "Plano" };

export default async function PlanoPage({ params }: PageProps<"/config/planos/[id]">) {
  const { id } = await params;
  const supabase = await criarClienteServidor();
  const [{ data: plano }, { data: regionais }, { data: vinculos }, { data: servicos }, { data: adicionais }, { data: ps }, { data: pa }] =
    await Promise.all([
      supabase.from("planos").select("id, nome, descricao, tipo_veiculo, ordem").eq("id", id).maybeSingle(),
      supabase.from("regionais").select("id, nome").order("nome"),
      supabase.from("plano_regionais").select("regional_id").eq("plano_id", id),
      supabase.from("servicos").select("id, nome").order("nome"),
      supabase.from("adicionais").select("id, nome, preco_centavos").order("nome"),
      supabase.from("plano_servicos").select("regional_id, servico_id, detalhe, ordem").eq("plano_id", id).order("ordem"),
      supabase.from("plano_adicionais").select("regional_id, adicional_id, preco_centavos, ordem").eq("plano_id", id).order("ordem"),
    ]);
  if (!plano) notFound();

  const composicoes = Object.fromEntries(
    (regionais ?? []).map((r) => [
      r.id,
      {
        servicos: (ps ?? []).filter((s) => s.regional_id === r.id).map((s) => ({ servico: s.servico_id, detalhe: s.detalhe ?? "" })),
        adicionais: (pa ?? [])
          .filter((a) => a.regional_id === r.id)
          .map((a) => ({ adicional: a.adicional_id, preco_centavos: a.preco_centavos })),
      },
    ]),
  );

  return (
    <Pagina
      titulo={`Plano ${plano.nome}`}
      descricao="Dados do plano e a composição em cada regional. As mensalidades ficam nas tabelas de preço."
      voltar={
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/config/planos">
            <ArrowLeftIcon /> Planos
          </Link>
        </Button>
      }
    >
      <EditorPlano
        plano={{
          ...plano,
          tipo_veiculo: plano.tipo_veiculo as "carro" | "moto" | "caminhao",
          regionais: (vinculos ?? []).map((v) => v.regional_id),
        }}
        regionais={regionais ?? []}
        servicos={servicos ?? []}
        adicionais={adicionais ?? []}
        composicoes={composicoes}
      />
    </Pagina>
  );
}
