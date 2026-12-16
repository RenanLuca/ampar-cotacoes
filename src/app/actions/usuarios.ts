"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { falha, mensagemDoBanco, type Resultado } from "@/lib/acao";
import { usuarioDaAction } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";

// Usuários são criados pelo administrador (não há cadastro público). A criação usa a
// service role, sempre depois de conferir que quem pediu é admin.

const schemaUsuario = z.object({
  nome: z.string().trim().min(2, "Informe o nome"),
  email: z.email("E-mail inválido"),
  senha: z.string().min(8, "A senha precisa de pelo menos 8 caracteres"),
  papel: z.enum(["admin", "vendedor"]),
  base_id: z.string().nullable(),
  whatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || v.length === 10 || v.length === 11, "WhatsApp com DDD"),
});

export async function criarUsuario(args: z.input<typeof schemaUsuario>): Promise<Resultado> {
  const { erro, usuario } = await usuarioDaAction({ admin: true });
  if (!usuario) return falha(erro);
  const p = schemaUsuario.safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);

  const admin = criarClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email: p.data.email.toLowerCase(),
    password: p.data.senha,
    email_confirm: true,
    user_metadata: { nome: p.data.nome },
  });
  if (error) {
    return falha(error.message.includes("already") ? "Já existe um usuário com esse e-mail." : error.message);
  }

  const { error: e } = await admin
    .from("profiles")
    .update({ nome: p.data.nome, papel: p.data.papel, base_id: p.data.base_id, whatsapp: p.data.whatsapp || null })
    .eq("id", data.user.id);
  if (e) return falha(mensagemDoBanco(e, "Usuário criado, mas não foi possível salvar o perfil"));

  revalidatePath("/config/usuarios");
  return { ok: true };
}

const schemaEdicao = z.object({
  id: z.string().uuid(),
  nome: z.string().trim().min(2, "Informe o nome"),
  papel: z.enum(["admin", "vendedor"]),
  base_id: z.string().nullable(),
  whatsapp: schemaUsuario.shape.whatsapp,
  ativo: z.boolean(),
  senha: z.string().optional(),
});

export async function editarUsuario(args: z.input<typeof schemaEdicao>): Promise<Resultado> {
  const { erro, usuario } = await usuarioDaAction({ admin: true });
  if (!usuario) return falha(erro);
  const p = schemaEdicao.safeParse(args);
  if (!p.success) return falha(p.error.issues[0].message);

  if (p.data.id === usuario.id && (p.data.papel !== "admin" || !p.data.ativo)) {
    return falha("Você não pode tirar o seu próprio acesso de administrador.");
  }

  const admin = criarClienteAdmin();
  const { error } = await admin
    .from("profiles")
    .update({
      nome: p.data.nome,
      papel: p.data.papel,
      base_id: p.data.base_id,
      whatsapp: p.data.whatsapp || null,
      ativo: p.data.ativo,
    })
    .eq("id", p.data.id);
  if (error) return falha(mensagemDoBanco(error, "Não foi possível salvar o usuário"));

  if (p.data.senha) {
    if (p.data.senha.length < 8) return falha("A nova senha precisa de pelo menos 8 caracteres");
    const { error: e } = await admin.auth.admin.updateUserById(p.data.id, { password: p.data.senha });
    if (e) return falha(`Perfil salvo, mas a senha não foi trocada: ${e.message}`);
  }
  // Usuário desativado perde a sessão na próxima requisição (o perfil inativo bloqueia o acesso).
  if (!p.data.ativo) await admin.auth.admin.signOut(p.data.id).catch(() => undefined);

  revalidatePath("/config/usuarios");
  return { ok: true };
}
