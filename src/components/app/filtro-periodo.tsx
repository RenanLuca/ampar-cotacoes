"use client";

import { UpdateIcon } from "@radix-ui/react-icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import { PERIODOS, type Periodo } from "@/lib/periodo";
import { cn } from "@/lib/utils";

/**
 * Troca o período dos números do Início (?periodo=15). O botão muda na hora; os números antigos
 * ficam na tela, com um indicador girando, até os novos chegarem do servidor.
 */
export function FiltroPeriodo({ atual }: { atual: Periodo }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pendente, iniciar] = useTransition();
  const [escolhido, setEscolhido] = useOptimistic(atual);

  function escolher(p: Periodo) {
    if (p === escolhido) return;
    iniciar(() => {
      setEscolhido(p);
      const novos = new URLSearchParams(params);
      novos.delete("aviso");
      if (p === PERIODOS[0]) novos.delete("periodo");
      else novos.set("periodo", String(p));
      const qs = novos.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        {pendente && <UpdateIcon className="size-3.5 animate-spin" aria-hidden />}
        Período
      </span>
      <div
        role="radiogroup"
        aria-label="Período dos números"
        aria-busy={pendente}
        className="inline-flex rounded-xl border bg-card p-1 shadow-xs"
      >
        {PERIODOS.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={p === escolhido}
            onClick={() => escolher(p)}
            className={cn(
              "h-8 rounded-lg px-3 text-sm font-medium transition-colors",
              p === escolhido ? "bg-marca text-white shadow-xs" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {p} dias
          </button>
        ))}
      </div>
    </div>
  );
}
