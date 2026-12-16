"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { criarClienteServidor } from "@/lib/supabase/server";

const ACESSO_INATIVO = "Seu acesso não está ativo. Fale com o administrador.";

const schemaLogin = z.object({
  email: z.email("Informe um e-mail válido"),
  senha: z.string().min(1, "Informe a senha"),
  voltar: z.string().optional(),
});

export async function entrar(dados: z.infer<typeof schemaLogin>) {
  const parsed = schemaLogin.safeParse(dados);
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.trim().toLowerCase(),
    password: parsed.data.senha,
  });
  if (error) {
    return { erro: error.message === "Invalid login credentials" ? "E-mail ou senha incorretos" : error.message };
  }

  // Senha certa não basta: o acesso precisa estar ativo (contas novas nascem inativas).
  const { data: perfil } = await supabase.from("profiles").select("ativo").eq("id", data.user.id).maybeSingle();
  if (!perfil?.ativo) {
    await supabase.auth.signOut();
    return { erro: ACESSO_INATIVO };
  }

  const voltar = parsed.data.voltar;
  redirect(voltar && voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
