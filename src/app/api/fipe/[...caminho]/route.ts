import { NextResponse, type NextRequest } from "next/server";

import { criarClienteServidor } from "@/lib/supabase/server";

// Proxy da API pública da FIPE (parallelum v2): evita CORS, guarda em cache por um dia
// e só aceita os caminhos de consulta que o formulário usa.
const API = "https://fipe.parallelum.com.br/api/v2";
const PERMITIDO =
  /^(cars|motorcycles|trucks)\/brands(\/\d+\/models(\/\d+\/years(\/[\w-]+)?)?)?$/;

export async function GET(_request: NextRequest, { params }: RouteContext<"/api/fipe/[...caminho]">) {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return NextResponse.json({ erro: "Faça login." }, { status: 401 });

  const { caminho } = await params;
  const rota = caminho.join("/");
  if (!PERMITIDO.test(rota)) return NextResponse.json({ erro: "Consulta não permitida." }, { status: 400 });

  try {
    const resposta = await fetch(`${API}/${rota}`, {
      headers: { accept: "application/json" },
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(10_000),
    });
    if (resposta.status === 429) {
      return NextResponse.json(
        { erro: "A FIPE está recusando consultas agora (limite de uso). Digite o valor à mão." },
        { status: 429 },
      );
    }
    if (!resposta.ok) {
      return NextResponse.json({ erro: "A FIPE não respondeu. Digite os dados à mão." }, { status: 502 });
    }
    return NextResponse.json(await resposta.json(), {
      headers: { "cache-control": "private, max-age=3600" },
    });
  } catch {
    return NextResponse.json({ erro: "A FIPE não respondeu. Digite os dados à mão." }, { status: 504 });
  }
}
