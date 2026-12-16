import { cn } from "@/lib/utils";

// O escudo (proteção) com um carro de frente dentro (o veículo protegido): creme sobre o verde da
// marca, com os faróis em âmbar. Lê bem de 16px (favicon) a tamanho grande, no claro e no escuro.
export const ESCUDO =
  "M18.9 3.4a3 3 0 0 1 2.2 0l12 4.6A3 3 0 0 1 35 10.8v8.4c0 8.6-5.8 15-14.1 18a2.6 2.6 0 0 1-1.8 0C10.8 34.2 5 27.8 5 19.2v-8.4A3 3 0 0 1 6.9 8l12-4.6Z";
/** Silhueta do carro: teto, carroceria e rodas. */
export const CARRO =
  "M13.6 18.6 15.3 14.3c.4-1 1.3-1.6 2.3-1.6h4.8c1 0 1.9.6 2.3 1.6l1.7 4.3ZM13.2 18h13.6a2.4 2.4 0 0 1 2.4 2.4v2.8a2.4 2.4 0 0 1-2.4 2.4H13.2a2.4 2.4 0 0 1-2.4-2.4v-2.8a2.4 2.4 0 0 1 2.4-2.4ZM13.2 24.4h1.2a1.2 1.2 0 0 1 1.2 1.2v1.4a1.2 1.2 0 0 1-1.2 1.2h-1.2A1.2 1.2 0 0 1 12 27v-1.4a1.2 1.2 0 0 1 1.2-1.2ZM25.6 24.4h1.2a1.2 1.2 0 0 1 1.2 1.2v1.4a1.2 1.2 0 0 1-1.2 1.2h-1.2a1.2 1.2 0 0 1-1.2-1.2v-1.4a1.2 1.2 0 0 1 1.2-1.2Z";
export const PARA_BRISA = "M16.6 16.9 17.5 14.9c.2-.4.5-.6.9-.6h3.2c.4 0 .7.2.9.6l.9 2Z";
export const FAROIS = "M13 21.6a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0ZM23.8 21.6a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0Z";
/** Cores do símbolo em hex, para onde não há CSS (favicon, imagem de compartilhamento). */
export const COR_MARCA = { escudo: "#1f5753", carro: "#f6f1e6", farol: "#f0b14c" };

export function LogoMarca({ className, contorno = false }: { className?: string; contorno?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8 shrink-0", className)} aria-hidden="true">
      <path
        d={ESCUDO}
        fill="var(--marca)"
        stroke={contorno ? "oklch(1 0 0 / 0.25)" : "none"}
        strokeWidth="1.2"
      />
      <path d={CARRO} fill={COR_MARCA.carro} />
      <path d={PARA_BRISA} fill="var(--marca)" />
      <path d={FAROIS} fill="var(--ambar)" />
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
