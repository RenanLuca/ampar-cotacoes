"use server";

import { obterUsuario } from "@/lib/auth";
import { lerFunil, type CartaoFunil } from "@/lib/funil";

export async function listarFunil(): Promise<CartaoFunil[]> {
  const usuario = await obterUsuario();
  if (!usuario) return [];
  return lerFunil();
}
