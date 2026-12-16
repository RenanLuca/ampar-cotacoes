import { ImageResponse } from "next/og";

import { CartaoCompartilhar, TAMANHO_CARTAO, fontesDoCartao } from "@/components/marca/cartao-compartilhar";
import { formatarCentavos } from "@/lib/cotacao/dinheiro";
import type { ResultadoOk } from "@/lib/cotacao/tipos";
import { formatarData } from "@/lib/datas";
import { formatarNumero } from "@/lib/dominio";
import { criarClienteServidor } from "@/lib/supabase/server";

export const alt = "Proposta de proteção veicular da Guarida";
export const size = TAMANHO_CARTAO;
export const contentType = "image/png";

type Proposta = {
  numero: number;
  valida_ate: string;
  snapshot: {
    resultado: ResultadoOk;
    cliente: { nome: string };
    veiculo: { marca: string; modelo: string; ano: number | null };
  };
};

// A imagem é pedida pelo robô do WhatsApp, nunca pelo cliente: lê sem contar visualização.
export default async function Imagem({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let p: Proposta | null = null;
  if (/^[a-f0-9]{20,64}$/.test(token)) {
    const supabase = await criarClienteServidor();
    const { data } = await supabase.rpc("proposta_publica", { p_token: token, p_contar: false });
    p = (data as Proposta | null) ?? null;
  }

  if (!p) return new ImageResponse(<CartaoCompartilhar />, { ...size, fonts: await fontesDoCartao() });

  const s = p.snapshot;
  const escolhido = s.resultado.planos.find((x) => x.selecionado);
  return new ImageResponse(
    (
      <CartaoCompartilhar
        dados={{
          numero: formatarNumero(p.numero),
          cliente: s.cliente.nome.split(" ")[0],
          veiculo: [s.veiculo.marca, s.veiculo.modelo, s.veiculo.ano].filter(Boolean).join(" "),
          plano: escolhido?.nome ?? null,
          mensalidade: escolhido ? formatarCentavos(escolhido.mensalidade_final_centavos) : null,
          validaAte: formatarData(p.valida_ate),
        }}
      />
    ),
    { ...size, fonts: await fontesDoCartao() },
  );
}
