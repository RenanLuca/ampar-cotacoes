import { cn } from "@/lib/utils";

// Escudo com cantos suaves e um "G" em arco: a inicial de Guarida desenhada como um abraço que
// protege o centro. Funciona em 16px (favicon) e em tamanho grande, sobre fundo claro ou escuro.
export const ESCUDO =
  "M18.9 3.4a3 3 0 0 1 2.2 0l12 4.6A3 3 0 0 1 35 10.8v8.4c0 8.6-5.8 15-14.1 18a2.6 2.6 0 0 1-1.8 0C10.8 34.2 5 27.8 5 19.2v-8.4A3 3 0 0 1 6.9 8l12-4.6Z";
export const ARCO_G = "M26.1 14.6a8.4 8.4 0 1 0 2.3 5.8H22.2";

export function LogoMarca({ className, contorno = false }: { className?: string; contorno?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8 shrink-0", className)} aria-hidden="true">
      <path
        d={ESCUDO}
        fill="var(--marca)"
        stroke={contorno ? "oklch(1 0 0 / 0.25)" : "none"}
        strokeWidth="1.2"
      />
      <path d={ARCO_G} fill="none" stroke="var(--ambar)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, claro = false }: { className?: string; claro?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMarca contorno={claro} />
      <span className="flex flex-col gap-1 leading-none">
        <span
          className={cn(
            "font-heading text-[1.2rem] font-bold tracking-[-0.02em]",
            claro ? "text-white" : "text-marca-escura",
          )}
        >
          Guarida
        </span>
        <span
          className={cn(
            "text-[9.5px] font-medium uppercase tracking-[0.2em]",
            claro ? "text-white/55" : "text-muted-foreground",
          )}
        >
          Proteção Veicular
        </span>
      </span>
    </span>
  );
}
