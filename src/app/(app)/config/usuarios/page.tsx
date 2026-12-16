import type { Metadata } from "next";

import { Pagina } from "@/components/app/pagina";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/server";

import { EditorUsuarios } from "./editor";

export const metadata: Metadata = { title: "Usuários" };

export default async function UsuariosPage() {
  const eu = await exigirAdmin();
  const supabase = await criarClienteServidor();
  const [{ data: usuarios }, { data: bases }] = await Promise.all([
    supabase.from("profiles").select("id, nome, email, whatsapp, papel, base_id, ativo").order("nome"),
    supabase.from("bases").select("id, nome").order("nome"),
  ]);
  return (
    <Pagina titulo="Usuários" descricao="Quem acessa o sistema. Não há cadastro público: só o administrador cria acessos.">
      <EditorUsuarios
        usuarios={(usuarios ?? []) as Parameters<typeof EditorUsuarios>[0]["usuarios"]}
        bases={bases ?? []}
        euId={eu.id}
      />
    </Pagina>
  );
}
