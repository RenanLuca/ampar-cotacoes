"use client";

import { ExclamationTriangleIcon } from "@radix-ui/react-icons";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { useDebounce } from "@/hooks/use-debounce";
import { ETAPA_POR_ID, formatarNumero, type Etapa } from "@/lib/dominio";
import { tempoAtras } from "@/lib/datas";
import { criarClienteNavegador } from "@/lib/supabase/client";

type Parecida = {
  id: string;
  numero: number;
  cliente_nome: string;
  etapa: Etapa;
  vendedor_nome: string;
  minha: boolean;
  por: "celular" | "placa";
  atualizado_em: string;
};

/**
 * Avisa (sem bloquear) quando já existe negociação com o mesmo celular ou a mesma placa,
 * inclusive de outro vendedor. A consulta passa por uma função do banco que devolve só o resumo.
 */
export function AvisoClienteRepetido({
  celular,
  placa,
  ignorar,
  admin,
}: {
  celular: string;
  placa: string;
  ignorar?: string;
  admin: boolean;
}) {
  const cel = useDebounce(celular.replace(/\D/g, ""), 400);
  const pl = useDebounce(placa.toUpperCase().replace(/[^A-Z0-9]/g, ""), 400);
  const pronto = cel.length >= 10 || pl.length === 7;

  const { data } = useQuery({
    queryKey: ["negociacoes-parecidas", cel, pl, ignorar],
    enabled: pronto,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await criarClienteNavegador().rpc("negociacoes_parecidas", {
        p_celular: cel.length >= 10 ? cel : null,
        p_placa: pl.length === 7 ? pl : null,
        p_ignorar: ignorar ?? null,
      });
      if (error) throw error;
      return (data ?? []) as Parecida[];
    },
  });

  if (!pronto || !data?.length) return null;

  return (
    <div role="status" className="rounded-2xl border border-amber-200 bg-ambar-claro/70 p-4 text-sm text-amber-950">
      <p className="flex items-center gap-2 font-medium">
        <ExclamationTriangleIcon className="shrink-0" />
        Esse cliente já está no sistema
      </p>
      <ul className="mt-2 space-y-1.5">
        {data.map((n) => {
          const texto = (
            <>
              Negociação nº {formatarNumero(n.numero, 5)} · {n.cliente_nome} ·{" "}
              {ETAPA_POR_ID[n.etapa]?.nome ?? n.etapa} · {n.minha ? "sua" : `de ${n.vendedor_nome}`} · mesmo{" "}
              {n.por === "placa" ? "veículo (placa)" : "celular"} · atualizada {tempoAtras(n.atualizado_em)}
            </>
          );
          return (
            <li key={n.id}>
              {n.minha || admin ? (
                <Link href={`/negociacoes/${n.id}`} className="underline underline-offset-2 hover:text-amber-800">
                  {texto}
                </Link>
              ) : (
                texto
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-amber-900/80">
        {data.some((n) => n.minha || admin)
          ? "Se for o mesmo cliente, continue pela negociação que já existe em vez de criar outra."
          : "Combine com o colega antes de seguir, para o cliente não receber duas propostas."}
      </p>
    </div>
  );
}
