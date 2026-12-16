import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Esqueletos das telas: mesmo desenho e espaçamento da página de verdade, para a troca não pular.

function Cabecalho({ acao = true, voltar = false }: { acao?: boolean; voltar?: boolean }) {
  return (
    <>
      {voltar && <Skeleton className="mb-4 h-5 w-28" />}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
        <div className="space-y-2.5">
          <Skeleton className="h-8 w-64 sm:h-9" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        {acao && <Skeleton className="h-9 w-40 rounded-lg" />}
      </div>
    </>
  );
}

function Moldura({ children, largura = "max-w-6xl" }: { children: React.ReactNode; largura?: string }) {
  return (
    <div
      className={cn("mx-auto w-full px-4 py-6 sm:px-6 lg:px-10 lg:py-10", largura)}
      role="status"
      aria-live="polite"
      aria-label="Carregando"
    >
      {children}
      <span className="sr-only">Carregando…</span>
    </div>
  );
}

function Cartao({ className, linhas = 3 }: { className?: string; linhas?: number }) {
  return (
    <div className={cn("space-y-3 rounded-2xl border bg-card p-5 shadow-xs", className)}>
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: linhas }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i % 2 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

/** Página genérica: cabeçalho e uma grade de cartões. */
export function EsqueletoPagina() {
  return (
    <Moldura>
      <Cabecalho />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Cartao linhas={4} />
        <Cartao linhas={4} />
        <Cartao linhas={4} />
      </div>
    </Moldura>
  );
}

/** Listas e tabelas (histórico, configuração). */
export function EsqueletoLista({ filtros = true }: { filtros?: boolean }) {
  return (
    <Moldura>
      <Cabecalho />
      {filtros && (
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <Skeleton className="h-10 w-full rounded-lg sm:max-w-sm" />
          <Skeleton className="h-10 w-full rounded-lg sm:w-52" />
        </div>
      )}
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <div className="border-b bg-muted/50 px-4 py-3">
          <Skeleton className="h-4 w-1/2" />
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b px-4 py-4 last:border-0">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48 max-w-full" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="hidden h-4 w-24 sm:block" />
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
        ))}
      </div>
    </Moldura>
  );
}

/** Funil: colunas com cartões. */
export function EsqueletoFunil() {
  return (
    <Moldura largura="max-w-[1500px]">
      <Cabecalho />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-10 w-full rounded-lg sm:max-w-sm" />
        <Skeleton className="h-10 w-full rounded-lg sm:w-56" />
      </div>
      <div className="-mx-4 flex gap-3 overflow-hidden px-4 sm:-mx-6 sm:px-6">
        {[2, 1, 2, 1, 0].map((cartoes, i) => (
          <div key={i} className="w-[82vw] shrink-0 space-y-2 rounded-2xl bg-muted/70 p-2.5 sm:w-64 2xl:flex-1">
            <Skeleton className="m-1.5 h-4 w-28 bg-card" />
            {Array.from({ length: cartoes }, (_, j) => (
              <div key={j} className="space-y-2 rounded-xl border bg-card p-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))}
            {cartoes === 0 && <div className="h-20 rounded-xl border border-dashed" />}
          </div>
        ))}
      </div>
    </Moldura>
  );
}

/** Detalhe da negociação. */
export function EsqueletoNegociacao() {
  return (
    <Moldura>
      <Cabecalho voltar />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Cartao linhas={4} />
          <Skeleton className="h-6 w-32" />
          <Cartao className="h-64" linhas={6} />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-6 w-28" />
          <Cartao linhas={5} />
        </div>
      </div>
    </Moldura>
  );
}

/** Cotador: veículo, cupom, planos e resumo. */
export function EsqueletoCotador() {
  return (
    <Moldura>
      <Cabecalho voltar acao={false} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="@container space-y-5">
          <Cartao linhas={2} />
          <Skeleton className="h-16 rounded-2xl" />
          <div className="grid gap-4 @2xl:grid-cols-2">
            <Skeleton className="h-[420px] rounded-2xl" />
            <Skeleton className="h-[420px] rounded-2xl" />
          </div>
        </div>
        <Cartao className="hidden self-start lg:block" linhas={5} />
      </div>
    </Moldura>
  );
}

/** Formulário (nova negociação). */
export function EsqueletoFormulario() {
  return (
    <Moldura largura="max-w-5xl">
      <Cabecalho acao={false} />
      <div className="space-y-5">
        <Cartao className="h-44" linhas={3} />
        <Cartao className="h-72" linhas={5} />
      </div>
    </Moldura>
  );
}
