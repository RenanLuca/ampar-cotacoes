import { cn } from "@/lib/utils";

/**
 * Marca da Guarida: um escudo com um arco (a "guarida", o abrigo) e uma estrada saindo dele.
 */
export function LogoMarca({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8", className)} aria-hidden="true">
      <path
        d="M20 2.5 34.5 8v11.2c0 8.8-5.9 15.4-14.5 18.3C11.4 34.6 5.5 28 5.5 19.2V8L20 2.5Z"
        fill="var(--marca)"
      />
      <path
        d="M12 26V19.5a8 8 0 0 1 16 0V26"
        fill="none"
        stroke="var(--ambar)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M18.4 26.5h3.2l1.4 6.2h-6l1.4-6.2Z" fill="oklch(0.985 0.01 180)" />
    </svg>
  );
}

export function Logo({ className, claro = false }: { className?: string; claro?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMarca />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-heading text-lg font-semibold tracking-tight",
            claro ? "text-white" : "text-marca-escura",
          )}
        >
          Guarida
        </span>
        <span className={cn("text-[10px] uppercase tracking-[0.14em]", claro ? "text-white/60" : "text-muted-foreground")}>
          Proteção Veicular
        </span>
      </span>
    </span>
  );
}
