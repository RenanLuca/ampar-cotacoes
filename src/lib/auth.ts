import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { criarClienteServidor } from "@/lib/supabase/server";

export type Papel = "admin" | "vendedor";

export type Usuario = {
  id: string;
  nome: string;
  email: string;
  whatsapp: string | null;
  papel: Papel;
  base_id: string | null;
  ativo: boolean;
};

/** Usuário logado (verificado pelo JWT) com o perfil. Uma leitura por requisição. */
export const obterUsuario = cache(async (): Promise<Usuario | null> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;

  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, nome, email, whatsapp, papel, base_id, ativo")
    .eq("id", id)
    .maybeSingle();
  if (!perfil || !perfil.ativo) return null;
  return perfil as Usuario;
});

export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await obterUsuario();
  // Sem sessão, o proxy já mandou pro login. Com sessão mas sem perfil ativo (desativado pelo
  // admin ou conta criada fora do sistema), a sessão é encerrada para não voltar em loop.
  if (!usuario) redirect("/sair?motivo=inativo");
  return usuario;
}

export async function exigirAdmin(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (usuario.papel !== "admin") redirect("/?aviso=somente-admin");
  return usuario;
}

/** Para Server Actions: devolve o erro em vez de redirecionar. */
export async function usuarioDaAction(opcoes?: { admin?: boolean }) {
  const usuario = await obterUsuario();
  if (!usuario) return { erro: "Sua sessão expirou. Entre de novo." as const, usuario: null };
  if (opcoes?.admin && usuario.papel !== "admin") {
    return { erro: "Só o administrador pode fazer isso." as const, usuario: null };
  }
  return { erro: null, usuario };
}
