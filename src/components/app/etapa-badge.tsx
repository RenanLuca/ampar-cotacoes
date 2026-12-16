import { ETAPA_POR_ID, type Etapa } from "@/lib/dominio";
import { cn } from "@/lib/utils";

export function EtapaBadge({ etapa, className }: { etapa: Etapa; className?: string }) {
  const e = ETAPA_POR_ID[etapa];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        e.cor,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", e.ponto)} />
      {e.nome}
    </span>
  );
}
