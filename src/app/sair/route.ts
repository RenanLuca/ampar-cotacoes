import { NextResponse, type NextRequest } from "next/server";

import { criarClienteServidor } from "@/lib/supabase/server";

// Encerra a sessão e volta pro login. Usado quando o perfil não está ativo.
export async function GET(request: NextRequest) {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  const url = new URL("/login", request.url);
  if (request.nextUrl.searchParams.get("motivo") === "inativo") url.searchParams.set("motivo", "inativo");
  return NextResponse.redirect(url);
}
