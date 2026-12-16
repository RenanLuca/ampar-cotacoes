import { cn } from "@/lib/utils";

// Ampar: a rosa dos ventos num selo quadrado (rumo certo, alguém olhando por você). A estrela de quatro pontas em creme sobre o
// azul-marinho, com a ponta do norte em coral. Lê bem de 16px (favicon) a tamanho grande.
export const SELO =
  "M12 3h16a9 9 0 0 1 9 9v16a9 9 0 0 1-9 9H12a9 9 0 0 1-9-9V12a9 9 0 0 1 9-9Z";
/** A rosa dos ventos inteira (as quatro pontas), também usada grande como decoração. */
export const ROSA = "M20 4 23 17 36 20 23 23 20 36 17 23 4 20 17 17Z";
/** As três pontas que não são o norte, em creme. */
export const ROSA_SUL = "M20 20 23 17 36 20 23 23 20 36 17 23 4 20 17 17Z";
/** A ponta do norte, em coral. */
export const PONTA_NORTE = "M20 4 23 17 20 20 17 17Z";
/** Cores do símbolo em hex, para onde não há CSS (favicon, imagem de compartilhamento). */
export const COR_MARCA = { selo: "#1b2a4a", rosa: "#f6f5f2", norte: "#ff7a59" };

export function LogoMarca({ className, contorno = false }: { className?: string; contorno?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8 shrink-0", className)} aria-hidden="true">
      <path
        d={SELO}
        fill="var(--marca)"
        stroke={contorno ? "oklch(1 0 0 / 0.22)" : "none"}
        strokeWidth="1.2"
      />
      <path d={ROSA_SUL} fill={COR_MARCA.rosa} />
      <path d={PONTA_NORTE} fill="var(--destaque)" />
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
          Ampar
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
