import { ImageResponse } from "next/og";

import { CartaoCompartilhar, TAMANHO_CARTAO, fontesDoCartao } from "@/components/marca/cartao-compartilhar";

export const alt = "Guarida Proteção Veicular";
export const size = TAMANHO_CARTAO;
export const contentType = "image/png";

export default async function Imagem() {
  return new ImageResponse(<CartaoCompartilhar />, { ...size, fonts: await fontesDoCartao() });
}
