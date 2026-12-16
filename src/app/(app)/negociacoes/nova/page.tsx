import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { FormNegociacao } from "@/components/negociacao/form-negociacao";
import { exigirUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Nova negociação" };

export default async function NovaNegociacaoPage() {
  const usuario = await exigirUsuario();
  const supabase = await criarClienteServidor();
  const { data: bases } = await supabase.from("bases").select("id, nome").order("nome");

  return (
    <Pagina
      titulo="Nova negociação"
      descricao="Cadastre o cliente e o veículo. Em seguida você vê os planos com o preço certo."
      largura="max-w-5xl"
    >
      <FormNegociacao bases={bases ?? []} admin={usuario.papel === "admin"} baseDoUsuario={usuario.base_id} />
    </Pagina>
  );
}
