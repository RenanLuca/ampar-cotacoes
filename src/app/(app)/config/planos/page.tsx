import { ArrowRightIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";

import { Pagina } from "@/components/app/pagina";
import { Badge } from "@/components/ui/badge";
import { criarClienteServidor } from "@/lib/supabase/server";

import { NovoPlano } from "./novo-plano";

export const metadata: Metadata = { title: "Planos" };

export default async function PlanosPage() {
  const supabase = await criarClienteServidor();
  const [{ data: planos }, { data: regionais }, { data: vinculos }, { data: servicos }, { data: adicionais }] =
    await Promise.all([
      supabase.from("planos").select("id, nome, descricao, tipo_veiculo, ordem").order("ordem"),
      supabase.from("regionais").select("id, nome").order("nome"),
      supabase.from("plano_regionais").select("plano_id, regional_id"),
      supabase.from("plano_servicos").select("plano_id, regional_id"),
      supabase.from("plano_adicionais").select("plano_id, regional_id"),
    ]);

  const contar = (lista: { plano_id: string; regional_id: string }[] | null, p: string, r: string) =>
    (lista ?? []).filter((x) => x.plano_id === p && x.regional_id === r).length;

  return (
    <Pagina
      titulo="Planos"
      descricao="O que cada plano inclui em cada regional e os adicionais que oferece."
      acoes={
        <NovoPlano
          regionais={(regionais ?? []).map((r) => r.id)}
          proximaOrdem={Math.max(0, ...(planos ?? []).map((p) => p.ordem)) + 10}
        />
      }
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(planos ?? []).map((p) => {
          const atendidas = (vinculos ?? []).filter((v) => v.plano_id === p.id).map((v) => v.regional_id);
          return (
            <Link
              key={p.id}
              href={`/config/planos/${p.id}`}
              className="group flex flex-col rounded-2xl border bg-card p-5 shadow-xs transition-colors hover:border-marca/50"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-semibold">{p.nome}</h2>
                  <p className="text-sm text-muted-foreground">{p.descricao}</p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {p.tipo_veiculo}
                </Badge>
              </div>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm">
                {(regionais ?? []).map((r) => (
                  <li key={r.id} className="flex justify-between gap-2">
                    <span className={atendidas.includes(r.id) ? "" : "text-muted-foreground line-through"}>{r.nome}</span>
                    <span className="tabular text-muted-foreground">
                      {contar(servicos, p.id, r.id)} serviços · {contar(adicionais, p.id, r.id)} adicionais
                    </span>
                  </li>
                ))}
              </ul>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-marca">
                Editar composição <ArrowRightIcon className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </Pagina>
  );
}
