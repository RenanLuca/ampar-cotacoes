import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { paraFormatoEsperado } from "@/lib/cotacao/conferencia";
import { criarFonteSupabase } from "@/lib/cotacao/fonte-supabase";
import { cotar } from "@/lib/cotacao/motor";
import type { EntradaCotacao } from "@/lib/cotacao/tipos";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * POST /api/cotar
 * Corpo: a entrada no formato do playbook (ou uma lista de entradas).
 * ?formato=esperado devolve no mesmo formato de `casos_de_conferencia[].esperado`.
 * Autenticação: a sessão do navegador ou `Authorization: Bearer <access_token>` do Supabase.
 * Só simula: não grava nada.
 */
async function autenticado(request: NextRequest): Promise<boolean> {
  const bearer = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (bearer) {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data } = await supabase.auth.getUser(bearer);
    return Boolean(data.user);
  }
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  return Boolean(data?.claims?.sub);
}

export async function POST(request: NextRequest) {
  if (!(await autenticado(request))) {
    return NextResponse.json({ erro: "Faça login para cotar." }, { status: 401 });
  }

  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ status: "erro", codigo: "entrada_invalida", mensagem: "JSON inválido" }, { status: 400 });
  }

  const formatoEsperado = request.nextUrl.searchParams.get("formato") === "esperado";
  const fonte = criarFonteSupabase();
  const responder = async (entrada: EntradaCotacao) => {
    const resultado = await cotar(entrada, fonte);
    return formatoEsperado ? paraFormatoEsperado(resultado) : resultado;
  };

  try {
    const resposta = Array.isArray(corpo)
      ? await Promise.all(corpo.map((e) => responder(e as EntradaCotacao)))
      : await responder(corpo as EntradaCotacao);
    return NextResponse.json(resposta);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ erro: "Falha ao cotar. Tente de novo." }, { status: 500 });
  }
}
