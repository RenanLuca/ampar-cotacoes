"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import type { Resultado } from "@/lib/acao";

/**
 * Envolve uma Server Action num useMutation: loading, toast de sucesso/erro e refresh da tela.
 */
export function useAcao<A, T extends object>(
  acao: (args: A) => Promise<Resultado<T>>,
  opcoes: {
    sucesso?: string | ((r: T) => string | null);
    aoConcluir?: (r: T) => void;
    atualizar?: boolean;
  } = {},
) {
  const router = useRouter();
  return useMutation({
    mutationFn: async (args: A) => {
      const r = await acao(args);
      if (!r.ok) throw new Error(r.erro);
      return r as T;
    },
    onSuccess: (r) => {
      const msg = typeof opcoes.sucesso === "function" ? opcoes.sucesso(r) : opcoes.sucesso;
      if (msg) toast.success(msg);
      if (opcoes.atualizar !== false) router.refresh();
      opcoes.aoConcluir?.(r);
    },
    onError: (e: Error) => {
      toast.error(e.message || "Algo deu errado. Tente de novo.");
    },
  });
}
