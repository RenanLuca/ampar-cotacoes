"use client";

import { CheckIcon } from "@radix-ui/react-icons";

import { cn } from "@/lib/utils";

/** Grupo de chips selecionáveis (multi-seleção). */
export function Chips({
  opcoes,
  selecionados,
  aoMudar,
  rotulo,
}: {
  opcoes: { valor: string; rotulo: string; detalhe?: string }[];
  selecionados: string[];
  aoMudar: (valores: string[]) => void;
  rotulo: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={rotulo}>
      {opcoes.map((o) => {
        const ativo = selecionados.includes(o.valor);
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={ativo}
            title={o.detalhe}
            onClick={() => aoMudar(ativo ? selecionados.filter((s) => s !== o.valor) : [...selecionados, o.valor])}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors",
              ativo ? "border-marca bg-marca text-white" : "bg-card hover:border-marca/50",
            )}
          >
            {ativo && <CheckIcon className="size-3.5" />}
            {o.rotulo}
            {o.detalhe && !ativo && <span className="text-xs text-muted-foreground">· {o.detalhe}</span>}
          </button>
        );
      })}
    </div>
  );
}
