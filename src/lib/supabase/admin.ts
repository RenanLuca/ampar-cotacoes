import "server-only";

import { createClient } from "@supabase/supabase-js";

import { SUPABASE_URL } from "./env";

/**
 * Cliente com a service role: ignora o RLS. Só no servidor, e só depois de conferir
 * a sessão e o papel de quem pediu. Usado para gravar cotações (o retrato só o servidor
 * grava) e para administrar usuários.
 */
export function criarClienteAdmin() {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!chave) throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada");
  return createClient(SUPABASE_URL, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
