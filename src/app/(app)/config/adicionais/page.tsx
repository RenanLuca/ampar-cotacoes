import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { criarClienteServidor } from "@/lib/supabase/server";

import { EditorAdicionais } from "./editor";

export const metadata: Metadata = { title: "Adicionais" };

export default async function AdicionaisPage() {
  const supabase = await criarClienteServidor();
  const [{ data: adicionais }, { data: conflitos }, { data: uso }] = await Promise.all([
    supabase.from("adicionais").select("id, nome, preco_centavos").order("nome"),
    supabase.from("adicional_conflitos").select("adicional_id, conflita_com"),
    supabase.from("plano_adicionais").select("adicional_id"),
  ]);
  const lista = (adicionais ?? []).map((a) => ({
    ...a,
    conflita_com: (conflitos ?? []).filter((c) => c.adicional_id === a.id).map((c) => c.conflita_com),
    planos: (uso ?? []).filter((u) => u.adicional_id === a.id).length,
  }));
  return (
    <Pagina titulo="Adicionais" descricao="Serviços extras com preço próprio, que somam na mensalidade.">
      <EditorAdicionais adicionais={lista} />
    </Pagina>
  );
}
